"""A teacher's own recording shared with a class through their Google Drive (app/classmedia.py; prototype
class_start, decisions 44 A via Drive, 45 A, 46 A)."""

from __future__ import annotations

import asyncio
from urllib.parse import parse_qs, urlparse

import pytest

from app import audio, classmedia, db, videos
from app.sync import oauth
from app.sync.drive import DriveError

from test_sync import FakeDrive, world  # noqa: F401  (pytest fixture)

FOLDER_ID = "folder-0123456789"


async def _chunks(data: bytes):
    yield data


def add_video(monkeypatch, name="Lesson 1.mp4", data=b"fake video bytes") -> dict:
    monkeypatch.setattr(audio, "probe_duration", lambda p: 42.0)
    return asyncio.run(videos.save_upload(name, _chunks(data)))


class FakeMyDrive:
    """Stands in for GoogleDrive's My Drive calls; records what was done."""

    def __init__(self, token=None, *, copy_fails=False, scope_missing=False):
        self.calls: list[tuple] = []
        self.copy_fails, self.scope_missing = copy_fails, scope_missing

    def close(self):
        pass

    def folder(self, name):
        if self.scope_missing:
            raise DriveError('Google Drive error 403: {"error": {"message": "Request had insufficient authentication scopes."}}')
        self.calls.append(("folder", name))
        return FOLDER_ID

    def upload_into(self, parent, name, path, mime):
        self.calls.append(("upload", parent, name, path.read_bytes(), mime))
        return {"id": "copy-abcdefghij"}

    def copy_into(self, file_id, parent, name):
        if self.copy_fails:
            raise DriveError("Google Drive error 400: cannot copy")
        self.calls.append(("copy", file_id, parent, name))
        return {"id": "copy-klmnopqrst"}

    def download_to(self, file_id, dest):
        self.calls.append(("download", file_id))
        dest.write_bytes(b"from drive")

    def list(self):
        return [{"name": "v_other.mp4", "id": "appdata-file-1"}]

    def share_with_link(self, file_id):
        self.calls.append(("share", file_id))

    def stop_link(self, file_id):
        self.calls.append(("stop", file_id))


def signed_in(scopes):
    db.set_settings({"google_refresh_token": "r", "google_scopes": " ".join(scopes)})


def use(monkeypatch, fake):
    monkeypatch.setattr(classmedia, "GoogleDrive", lambda token: fake)
    monkeypatch.setattr(oauth, "access_token", lambda force=False: "t")


def test_the_copy_is_named_after_the_item():
    assert classmedia.file_name("Lesson 1: the market?", ".MP4") == "Lesson 1 the market.mp4"
    assert classmedia.file_name("a\\b/c", ".mp3") == "a b c.mp3"
    assert classmedia.file_name("", ".exe; rm") == "Tamkeen recording"
    assert len(classmedia.file_name("x" * 500, ".mp4")) == 124


def test_sharing_asks_google_for_drive_file_first(world, monkeypatch):
    _, a, _ = world
    with a:
        ep = add_video(monkeypatch)
        signed_in(["openid", oauth.SCOPES.split()[0]])
        fake = FakeMyDrive()
        use(monkeypatch, fake)
        with pytest.raises(classmedia.NeedsPermission):
            classmedia.share(ep["id"])
        assert fake.calls == []  # nothing touched in Drive before it is allowed
        # Allowed on the computer but taken back at Google: asked again.
        signed_in([oauth.FILES_SCOPE])
        use(monkeypatch, FakeMyDrive(scope_missing=True))
        with pytest.raises(classmedia.NeedsPermission):
            classmedia.share(ep["id"])


def test_a_file_on_this_computer_is_uploaded_to_the_class_folder_and_shared_by_link(world, monkeypatch):
    _, a, _ = world
    with a:
        ep = add_video(monkeypatch)
        signed_in([oauth.FILES_SCOPE])
        fake = FakeMyDrive()
        use(monkeypatch, fake)
        assert classmedia.share(ep["id"]) == {"drive": "copy-abcdefghij", "mime": "video/mp4"}
        assert fake.calls == [("folder", "Tamkeen class files"),
                              ("upload", FOLDER_ID, "Lesson 1.mp4", b"fake video bytes", "video/mp4"),
                              ("share", "copy-abcdefghij")]


def test_a_file_only_in_drive_is_copied_there(world, monkeypatch):
    _, a, _ = world
    with a:
        ep = add_video(monkeypatch)
        with db.session() as conn:  # (as if added on the phone: only in Drive)
            conn.execute("UPDATE episodes SET audio_path = NULL, remote_audio = 1, audio_url = 'drive:v_other.mp4' WHERE id = ?", (ep["id"],))
        signed_in([oauth.FILES_SCOPE])
        from app import sync
        sync._media_ids.clear()
        fake = FakeMyDrive()
        use(monkeypatch, fake)
        assert classmedia.share(ep["id"])["drive"] == "copy-klmnopqrst"
        assert ("copy", "appdata-file-1", FOLDER_ID, "Lesson 1.mp4") in fake.calls
        # Should Drive refuse to copy out of the app folder: down and up again.
        fake = FakeMyDrive(copy_fails=True)
        use(monkeypatch, fake)
        assert classmedia.share(ep["id"])["drive"] == "copy-abcdefghij"
        assert ("download", "appdata-file-1") in fake.calls
        assert ("upload", FOLDER_ID, "Lesson 1.mp4", b"from drive", "video/mp4") in fake.calls


def test_only_my_own_recordings_are_shared(world, monkeypatch):
    _, a, _ = world
    with a:
        signed_in([oauth.FILES_SCOPE])
        use(monkeypatch, FakeMyDrive())
        with pytest.raises(classmedia.ShareError):
            classmedia.share(999999)
        ep = add_video(monkeypatch)
        with db.session() as conn:  # (its feed made a podcast's: not one of my own files any more)
            conn.execute("UPDATE feeds SET url = 'https://example.com/feed' WHERE id = ?", (ep["feed_id"],))
        with pytest.raises(classmedia.ShareError, match="own audio and video"):
            classmedia.share(ep["id"])


def test_removing_the_item_takes_the_link_back(world, monkeypatch):
    _, a, _ = world
    with a:
        signed_in([oauth.FILES_SCOPE])
        fake = FakeMyDrive()
        use(monkeypatch, fake)
        assert classmedia.stop("copy-abcdefghij") == {"stopped": True}
        assert fake.calls == [("stop", "copy-abcdefghij")]
        with pytest.raises(classmedia.ShareError):
            classmedia.stop("../../etc")


def test_the_sign_in_asks_for_drive_file_only_when_sharing(monkeypatch):
    monkeypatch.setattr(oauth, "client_config", lambda: ("cid", "secret"))
    plain = parse_qs(urlparse(oauth.begin("http://127.0.0.1:1/api/sync/callback")).query)["scope"][0]
    asked = parse_qs(urlparse(oauth.begin("http://127.0.0.1:1/api/sync/callback", files=True)).query)["scope"][0]
    assert oauth.FILES_SCOPE not in plain.split()
    assert oauth.FILES_SCOPE in asked.split() and "https://www.googleapis.com/auth/drive.appdata" in asked.split()
    assert "https://www.googleapis.com/auth/drive " not in asked + " "  # never the whole of Drive
