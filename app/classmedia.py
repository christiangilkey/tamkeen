"""A teacher's own audio or video file, shared with a class through the teacher's own Google Drive
(prototype `class_start`; the owner's decisions 44 A "via Google Drive, not Supabase", 45 A, 46 A).
The phone's and web app's twin is mobile/src/js/classmedia.js.

The learner's own files live in Tamkeen's hidden app folder in their Drive (app/videos.py), which Google
never lets anyone share. So when a teacher adds one of them to a class, a copy goes into a visible folder
of their My Drive, "Tamkeen class files", and that copy is opened to "anyone with the link" (not listed or
searchable). Tamkeen keeps the copy's id inside the class item; students are never shown a Drive link.
When the teacher removes the item, the link sharing is taken back (`stop`); the copy stays in their Drive.

This needs Google's drive.file permission (only the files Tamkeen itself makes in My Drive), asked for the
first time it is used, as Google Calendar is (`oauth.FILES_SCOPE`).
"""

from __future__ import annotations

import os
import re
from typing import Any

from . import db, paths, videos
from .sync import oauth
from .sync.drive import DriveError, GoogleDrive

FOLDER = "Tamkeen class files"
OWN_FEEDS = (videos.LOCAL_FEED_URL, videos.AUDIO_FEED_URL)
DRIVE_ID = re.compile(r"^[A-Za-z0-9_-]{10,200}$")


class NeedsPermission(RuntimeError):
    """Sharing files in My Drive hasn't been allowed yet (or the permission was taken back)."""


class ShareError(RuntimeError):
    pass


def allowed() -> bool:
    return oauth.FILES_SCOPE in str(db.get_setting("google_scopes") or "").split()


def file_name(title: str, ext: str) -> str:
    """The copy's name in the teacher's Drive: the item's title (what the teacher sees there) and its kind."""
    base = " ".join(re.sub(r"[\\/:*?\"<>|\x00-\x1f]+", " ", str(title or "")).split())[:120].strip() or "Tamkeen recording"
    ext = ext if re.fullmatch(r"\.[A-Za-z0-9]{1,5}", ext or "") else ""
    return base + ext.lower()


def _own_episode(episode_id: int) -> dict[str, Any]:
    with db.session() as conn:
        row = conn.execute(
            "SELECT e.*, f.url AS feed_url FROM episodes e JOIN feeds f ON f.id = e.feed_id WHERE e.id = ? AND e.deleted = 0",
            (int(episode_id),),
        ).fetchone()
    if row is None:
        raise ShareError("That recording isn't in your library any more.")
    ep = dict(row)
    if ep.get("feed_url") not in OWN_FEEDS:
        raise ShareError("Only your own audio and video files are shared this way.")
    return ep


def _drive_error(exc: DriveError) -> Exception:
    text = str(exc)
    if re.search(r"has not been used|is disabled|accessNotConfigured|SERVICE_DISABLED", text):
        return ShareError("The Google Drive API isn't switched on for Tamkeen's Google project yet.")
    if re.search(r"error 40[13]", text) and re.search(r"insufficient|scope|PERMISSION", text, re.I):
        return NeedsPermission()
    return ShareError(f"Google Drive couldn't share the file: {text[:200]}")


def share(episode_id: int) -> dict[str, str]:
    """Put a copy of one of my own recordings in "Tamkeen class files" and open it to anyone with the link.
    Returns {"drive": the copy's id, "mime": its type}."""
    ep = _own_episode(episode_id)
    if not oauth.signed_in():
        raise ShareError("Sign in with Google first (Settings → Sync with Google Drive).")
    if not allowed():
        raise NeedsPermission()
    local = paths.audio_file(ep.get("audio_path"))
    drive_name = videos.drive_name(ep["audio_url"]) if videos.is_drive_media(ep.get("audio_url")) else ""
    ext = os.path.splitext(local.name if local else drive_name)[1]
    mime = str(ep.get("audio_type") or "") or videos.mime_for(local.name if local else drive_name)
    if not re.fullmatch(r"(audio|video)/[A-Za-z0-9.+-]{1,60}", mime):
        raise ShareError("Only audio and video files can be shared with a class.")
    name = file_name(ep.get("title") or "", ext)
    drive = GoogleDrive(lambda force: oauth.access_token(force))
    try:
        folder = drive.folder(FOLDER)
        if local is not None:  # (on this computer: sent from here)
            made = drive.upload_into(folder, name, local, mime)
        elif drive_name and ep.get("remote_audio"):  # (added on another device: copied inside Drive)
            from . import sync

            source = sync._media_id(drive, drive_name)
            try:
                made = drive.copy_into(source, folder, name)
            except DriveError:
                # (Should Drive refuse to copy out of the app folder: down to this computer and up again.)
                tmp = paths.tmp_dir() / f"class-share-{source[:40]}{ext.lower()}"
                try:
                    drive.download_to(source, tmp)
                    made = drive.upload_into(folder, name, tmp, mime)
                finally:
                    tmp.unlink(missing_ok=True)
        else:
            raise ShareError("This recording hasn't finished uploading from the other device yet.")
        file_id = str(made.get("id") or "")
        if not DRIVE_ID.match(file_id):
            raise ShareError("Google Drive didn't say where the copy went.")
        drive.share_with_link(file_id)
    except FileNotFoundError as exc:
        raise ShareError("The recording isn't in your Google Drive yet. Try again after it has synced.") from exc
    except DriveError as exc:
        raise _drive_error(exc) from exc
    finally:
        drive.close()
    return {"drive": file_id, "mime": mime}


def stop(file_id: str) -> dict[str, bool]:
    """Take back a shared copy's link (the teacher removed the item). The copy stays in their Drive."""
    if not DRIVE_ID.match(str(file_id or "")):
        raise ShareError("That isn't a shared file.")
    if not oauth.signed_in():
        raise ShareError("Sign in with Google first (Settings → Sync with Google Drive).")
    if not allowed():
        raise NeedsPermission()
    drive = GoogleDrive(lambda force: oauth.access_token(force))
    try:
        drive.stop_link(str(file_id))
    except DriveError as exc:
        raise _drive_error(exc) from exc
    finally:
        drive.close()
    return {"stopped": True}
