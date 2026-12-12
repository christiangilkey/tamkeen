"""Reels: the user's saves, judging what Whisper heard, storing, and syncing to another device."""

from __future__ import annotations

import pytest

from app import db, ids, reels
from app.transcriber import Segment, Word

from test_sync import FakeDrive, world  # noqa: F401  (pytest fixture)

NOW = 1_800_000_000.0
DAY = 86400


def seg(start, text, per_word=0.4):
    words = [Word(start + i * per_word, start + (i + 1) * per_word, w) for i, w in enumerate(text.split())]
    return Segment(start, start + len(words) * per_word, text, words)


# ----- usernames and choices -----

def test_usernames_are_tidied():
    assert reels.clean_username(" @Some.Creator ") == "some.creator"
    assert reels.clean_username("https://www.instagram.com/BBCArabic/reels/") == "bbcarabic"
    for bad in ("", "two words", "a" * 31, "naughty<script>", "https://www.instagram.com/reel/abc/"):
        with pytest.raises(reels.ReelError):
            reels.clean_username(bad)


def test_only_the_users_own_reels_are_offered(world):
    # The owner, 2026-12-11: no "Popular", "Only my creators" or "A mix" any more; reels come only from the
    # user's saves, a reel shared to Tamkeen, or a pasted link. Old choices go quietly; the collection stays.
    _, a, _ = world
    with a:
        db.set_settings({reels.SETTING: {"mode": "mix", "mine": ["first"], "selected": ["first"],
                                         "popular": {"ar": {"at": NOW, "creators": [{"username": "pop", "score": 3}]}},
                                         "seen": ["code_one_11"], "collection": "all"}})
        state = reels.load()
        assert not {"mode", "mine", "selected", "popular"} & set(state)
        assert state["seen"] == ["code_one_11"] and state["collection"] == "all"
        reels.update(collection=reels.ALL_SAVED)
        assert not {"mode", "mine", "selected", "popular"} & set(db.get_setting(reels.SETTING)), "gone once saved"
        with pytest.raises(TypeError):
            reels.update(mode="popular")  # noqa
    for gone in ("MODES", "COMEDY_WORDS", "rank_creators", "remember_popular", "popular_creators", "creators_to_visit",
                 "pick_candidates"):
        assert not hasattr(reels, gone), gone


# ----- judging what was heard -----

SPEECH = [seg(0.5, "يا جماعة احنا النهاردة رايحين نعمل فيديو جديد مع الراجل ده"), seg(6, "شوفوا المفاجأة اللي حصلت في الآخر")]


def test_a_reel_is_kept_only_if_it_is_spoken_in_the_language():
    assert reels.verdict("ar", "ar", 0.97, SPEECH, 12) == ""
    assert "English" in reels.verdict("ar", "en", 0.9, SPEECH, 12)
    assert reels.verdict("ar", "en", 0.3, SPEECH, 12) == "", "an unsure guess doesn't throw a reel out"
    assert "no speech" in reels.verdict("ar", "ar", 0.9, [seg(1, "يلا بينا")], 30)
    assert "no speech" in reels.verdict("ar", "ar", 0.9, SPEECH, 120), "a few words over two minutes of music"
    assert "no speech" in reels.verdict("ar", "ar", 0.9, [], 20)
    # An engine that can't name the language: the letters of the transcript decide.
    assert reels.verdict("ar", None, 0.0, SPEECH, 12) == ""
    assert "not in Russian" in reels.verdict("ru", None, 0.0, SPEECH, 12)


def test_language_is_asked_of_whisper_when_it_can_say():
    class Model:
        def detect_language(self, audio, vad_filter=False):
            return "ar", 0.93, [("ar", 0.93)]

    class Engine:
        model = Model()

    assert reels.spoken_language(Engine(), [0.0] * 16000, "ar") == ("ar", 0.93, 0.93)
    assert reels.spoken_language(object(), [0.0], "ar") == (None, 0.0, 0.0)

    class Torn:  # a real case: a 14-second Arabic reel heard as English by a whisker
        class model:
            @staticmethod
            def detect_language(audio, vad_filter=False):
                return "en", 0.53, [("en", 0.53), ("ar", 0.41), ("tl", 0.01)]

    assert reels.spoken_language(Torn(), [0.0], "ar") == ("en", 0.53, 0.41)
    assert reels.spoken_language(Torn(), [0.0], "ru") == ("en", 0.53, 0.0)


def test_a_near_tie_with_the_studied_language_is_not_thrown_out():
    assert not reels.other_language("ar", "en", 0.53, 0.41), "Arabic is a close second: listen to it as Arabic"
    assert reels.other_language("ar", "en", 0.97, 0.01)
    assert not reels.other_language("ar", "en", 0.4, 0.05), "not sure of anything"
    assert not reels.other_language("ar", "ar", 0.9, 0.9) and not reels.other_language("ar", None, 0.0, 0.0)
    assert reels.verdict("ar", "en", 0.53, SPEECH, 12, 0.41) == ""
    assert "English" in reels.verdict("ar", "en", 0.9, SPEECH, 12, 0.02)


def test_your_own_saves_are_never_skipped_for_language_or_little_speech():
    # A reel you picked: English-sounding, mostly music, whatever. Kept as long as anything is said.
    assert reels.verdict("ar", "en", 0.99, SPEECH, 12, 0.0, own_save=True) == ""
    assert reels.verdict("ar", "en", 0.99, [seg(1, "hello habibi")], 60, 0.0, own_save=True) == ""
    assert "nothing is said" in reels.verdict("ar", "en", 0.99, [], 20, 0.0, own_save=True)
    assert "English" in reels.verdict("ar", "en", 0.99, SPEECH, 12, 0.0), "found reels keep the strict rule"


def test_your_own_saves_are_kept_in_any_language_the_app_teaches():
    # Studying Arabic. A French save is kept as French; a Dutch one is still skipped (not taught).
    assert reels.language_to_use("ar", "fr", 0.95, True, 0.0) == "fr"
    assert reels.language_to_use("ar", "fr", 0.95, False, 0.0) == "ar", "only for your own saves, not for found reels"
    assert reels.language_to_use("ar", "nl", 0.95, True, 0.0) == "ar"
    assert reels.language_to_use("ar", "de", 0.95, True, 0.0) == "de", "German is taught now"
    assert reels.language_to_use("ar", "fr", 0.4, True, 0.0) == "ar", "not sure enough to call it French"
    assert reels.language_to_use("ar", "fr", 0.55, True, 0.4) == "ar", "a near tie goes to the language being studied"
    assert reels.language_to_use("ar", None, 0.0, True, 0.0) == "ar"


def test_hindi_heard_as_urdu_is_hindi():
    """Spoken Hindi and Urdu sound the same (only their writing differs): Whisper's "Urdu" is Hindi when
    Hindi is being studied, and is listened to as Hindi (in Devanagari)."""
    from app import languages

    assert languages.heard_as_study("ur", "hi") and languages.heard_as_study("hi", "hi")
    assert not languages.heard_as_study("ur", "ar") and not languages.heard_as_study("en", "hi")
    assert not reels.other_language("hi", "ur", 0.95, 0.02)
    assert reels.other_language("hi", "en", 0.95, 0.02)

    class Engine:
        class model:
            @staticmethod
            def detect_language(audio, vad_filter=False):
                return "ur", 0.7, [("ur", 0.7), ("hi", 0.2), ("en", 0.05)]

    assert reels.spoken_language(Engine(), [0.0], "hi") == ("hi", 0.7, 0.7)
    assert reels.spoken_language(Engine(), [0.0], "ar") == ("ur", 0.7, 0.0)


# ----- storing and syncing -----

def test_a_reel_is_stored_as_its_address_and_its_words(world):
    _, a, _ = world
    with a:
        ep = reels.save_reel("DdWrMMkitIL", "@HamoStreet1", "واحد صعيدي راكب حمار 😱 #كوميديا #ضحك\nmore", SPEECH,
                             "ar", "faster-whisper:large-v3:cuda", 158.6)
        assert ep["audio_url"] == "https://www.instagram.com/reel/DdWrMMkitIL/" and ep["audio_type"] == "video/instagram"
        assert ep["status"] == "done" and ep["description"] == "hamostreet1" and ep["guid"] == "DdWrMMkitIL"
        assert ep["title"] == "واحد صعيدي راكب حمار 😱", "the first line, without its hashtags"
        assert ep["duration"] == 158.6 and ep["language"] == "ar" and ep["words"] == 17
        with db.session() as conn:
            feed = conn.execute("SELECT url, uid FROM feeds WHERE id = ?", (ep["feed_id"],)).fetchone()
            words = conn.execute("SELECT start, text FROM words WHERE episode_id = ? ORDER BY idx", (ep["id"],)).fetchall()
            hits = conn.execute("SELECT COUNT(*) FROM segments_fts WHERE episode_id = ?", (ep["id"],)).fetchone()[0]
        assert feed["url"] == reels.LOCAL_FEED_URL and ep["uid"] == ids.episode_uid(feed["uid"], "DdWrMMkitIL")
        assert words[0]["text"] == "يا" and words[0]["start"] == 0.5 and hits == 2
        again = reels.save_reel("DdWrMMkitIL", "hamostreet1", "", SPEECH[:1], "ar", "m")
        assert again["id"] == ep["id"] and again["title"] == "@hamostreet1" and again["words"] == 11
        for code, creator in (("bad code!", "x"), ("DdWrMMkitIL", "not a name")):
            with pytest.raises(reels.ReelError):
                reels.save_reel(code, creator, "", SPEECH, "ar", "m")
        with pytest.raises(reels.ReelError):
            reels.save_reel("DdWrMMkitIL", "x", "", [Segment(0, 1, "  ", [])], "ar", "m")


def test_why_a_reel_could_not_be_used_is_remembered_until_it_is_kept(world):
    _, a, _ = world
    with a:
        reels.mark_outcome("code_one_11", "can't be shown outside Instagram")
        reels.mark_outcome("code_two_22", "nothing is said in it")
        assert reels.load()["skipped"] == {"code_one_11": "can't be shown outside Instagram", "code_two_22": "nothing is said in it"}
        reels.mark_outcome("code_one_11")  # tried again later and kept
        assert reels.load()["skipped"] == {"code_two_22": "nothing is said in it"}
        reels.update(collection=reels.ALL_SAVED)
        assert reels.load()["skipped"], "changing a choice doesn't lose it"


def test_the_picking_list_is_tidied():
    posts = [
        {"code": "ABCDEFGHIJK", "user": "Some.One", "caption": "first line\n  second", "seconds": "14.6", "thumb": "https://scontent.cdninstagram.com/a.jpg?x=1"},
        {"code": "ABCDEFGHIJK", "user": "again"},
        {"code": "bad code"},
        {"code": "PHOTO123456", "video": False, "thumb": "https://evil.example/a.jpg", "user": "not a name!"},
    ]
    assert reels.tidy_listing(posts) == [
        {"code": "ABCDEFGHIJK", "user": "some.one", "caption": "first line second", "video": True, "seconds": 14, "thumb": "https://scontent.cdninstagram.com/a.jpg?x=1"},
        {"code": "PHOTO123456", "user": "", "caption": "", "video": False, "seconds": 0, "thumb": ""},
    ]
    assert len(reels.tidy_listing([{"code": f"code_{i:06d}"} for i in range(200)])) == reels.LIST_LIMIT
    for ok in ("https://scontent-sjc3-1.cdninstagram.com/v/x.jpg", "https://instagram.fabc1-1.fna.fbcdn.net/x.jpg"):
        assert reels.thumb_allowed(ok)
    for bad in ("http://x.cdninstagram.com/x.jpg", "https://cdninstagram.com.evil.net/x.jpg", "https://evil.example/cdninstagram.com/x.jpg",
                "https://127.0.0.1/x.jpg", "file:///c:/x.jpg", "", "nonsense"):
        assert not reels.thumb_allowed(bad), bad


def test_picking_api(client, monkeypatch):
    monkeypatch.delenv("APS_DESKTOP", raising=False)
    assert client.get("/api/reels/saved").json() == {"collection": "", "at": 0.0, "posts": []}
    for path, body in (("/api/reels/saved/list", {"collection": "all"}), ("/api/reels/saved/send", {"codes": ["ABCDEFGHIJK"]})):
        r = client.post(path, json=body)
        assert r.status_code == 400 and "installed computer app" in r.json()["detail"], path
    assert client.post("/api/reels/saved/list", json={"collection": "no-such"}).status_code == 400
    assert client.get("/api/reels/thumb", params={"u": "https://evil.example/x.jpg"}).status_code == 400


def test_seen_reels_are_remembered(world):
    _, a, _ = world
    with a:
        reels.mark_seen(["a", "b"])
        reels.mark_seen(["b", "c"])
        assert reels.load()["seen"] == ["a", "b", "c"]


def test_a_reel_reaches_the_phone_as_words_only(world):
    drive, a, b = world
    with a:
        ep = reels.save_reel("DdWrMMkitIL", "hamostreet1", "caption", SPEECH, "ar", "faster-whisper:large-v3:cuda", 158.6)
    r = a.sync(drive)
    assert r.uploaded_transcripts >= 1 and r.uploaded_audio == 0, "nothing of the video is stored or sent"
    assert not [f for f in drive.files.values() if f["name"].startswith("v_")]
    rb = b.sync(drive)
    with b:
        with db.session() as conn:
            row = conn.execute("SELECT * FROM episodes WHERE uid = ?", (ep["uid"],)).fetchone()
            n = conn.execute("SELECT COUNT(*) FROM words WHERE episode_id = ?", (row["id"],)).fetchone()[0]
        assert row["feed_id"] not in rb.new_feeds, "the Reels list has no RSS to fetch"
        assert row["status"] == "done" and row["audio_type"] == "video/instagram" and row["guid"] == "DdWrMMkitIL" and n == 17


@pytest.fixture()
def client(fresh_db):
    from fastapi.testclient import TestClient

    from app.main import create_app

    with TestClient(create_app(start_worker=False)) as c:
        yield c


def test_reels_api(client, monkeypatch):
    monkeypatch.delenv("APS_DESKTOP", raising=False)
    view = client.get("/api/reels").json()
    assert view["available"] is False and view["status"]["running"] is False
    assert not {"mode", "mine", "selected", "popular"} & set(view), "only the user's own saves are offered"
    assert client.post("/api/reels/batch", json={"count": 10}).status_code in (404, 405), "no batch of reels Tamkeen finds"
    assert client.post("/api/reels/cancel").json()["running"] is False


def test_the_episode_list_says_each_reels_language(client):
    # The reel player on the computer draws the words in this language (direction, dictionaries,
    # lookups); without it every reel was taken for Arabic.
    from app import db
    db.set_settings({"study_language": "es"})
    reels.save_reel("DdWrMMkitIL", "creator", "", SPEECH, "es", "m")
    feed = next(f for f in client.get("/api/feeds").json() if f["url"] == reels.LOCAL_FEED_URL)
    items = client.get(f"/api/episodes?feed_id={feed['id']}").json()["items"]
    assert [e["language"] for e in items] == ["es"]


# ----- reels from the user's own Instagram saves -----

SAVED_LINKS = [
    {"path": "/me.name/saved/arabic-comedy/18012345678901234/", "name": "Arabic comedy\n12 posts"},
    {"path": "/me.name/saved/all-posts/", "name": "All posts"},                 # not a collection of its own
    {"path": "/me.name/saved/to-watch/17900000000000001", "name": ""},          # no name shown, no final slash
    {"path": "/me.name/saved/arabic-comedy/18012345678901234/?x=1", "name": "again"},  # the same one twice
    {"path": "/someone/p/ABCDEFGHIJK/", "name": "a post"},
    {"path": "https://evil.example/me/saved/x/18012345678901234/", "name": "elsewhere"},
    "nonsense",
]


def test_saved_collections_are_read_from_the_saved_pages_links(world):
    _, a, _ = world
    with a:
        found = reels.remember_collections(SAVED_LINKS)
        assert found == [
            {"id": "18012345678901234", "name": "Arabic comedy", "path": "/me.name/saved/arabic-comedy/18012345678901234/"},
            {"id": "17900000000000001", "name": "Collection 2", "path": "/me.name/saved/to-watch/17900000000000001/"},
        ]
        state = reels.load()
        assert state["collection"] == "all", "until one is chosen, it is everything saved"
        assert reels.saved_path(state, "Me.Name") == "/me.name/saved/all-posts/"
        state = reels.update(collection="17900000000000001")
        assert reels.saved_path(state, "me.name") == "/me.name/saved/to-watch/17900000000000001/"
        with pytest.raises(reels.ReelError):
            reels.update(collection="555")
        # The collection was deleted on Instagram: the choice falls back to everything saved.
        reels.remember_collections(SAVED_LINKS[:1])
        assert reels.load()["collection"] == "all"


def test_saved_choices_through_the_api(client, monkeypatch):
    monkeypatch.delenv("APS_DESKTOP", raising=False)
    reels.remember_collections(SAVED_LINKS)
    view = client.get("/api/reels").json()
    assert view["collections"] == [{"id": "18012345678901234", "name": "Arabic comedy"}, {"id": "17900000000000001", "name": "Collection 2"}]
    assert "path" not in view["collections"][0], "the page only needs names; the address (with the username) stays behind"
    view = client.put("/api/reels/choices", json={"collection": "18012345678901234"}).json()
    assert view["collection"] == "18012345678901234"
    assert client.put("/api/reels/choices", json={"collection": "nope"}).status_code == 400
    r = client.post("/api/reels/collections")
    assert r.status_code == 400 and "installed computer app" in r.json()["detail"]


# ----- reels Instagram plays only to someone signed in -----

def test_a_reel_that_needs_a_sign_in_is_marked_in_its_address(world):
    _, a, _ = world
    with a:
        plain = reels.save_reel("PLAINreel01", "someone", "x", SPEECH, "ar", "m")
        assert plain["audio_url"] == "https://www.instagram.com/reel/PLAINreel01/" and not reels.needs_signin(plain["audio_url"])
        marked = reels.save_reel("MUSICreel02", "someone", "x", SPEECH, "ar", "m", signin=True)
        assert marked["audio_url"] == "https://www.instagram.com/reel/MUSICreel02/#signin" and reels.needs_signin(marked["audio_url"])
        assert marked["audio_type"] == "video/instagram" and marked["guid"] == "MUSICreel02", "still an ordinary reel otherwise"
        # Saved again later, when its embed page does play: the mark goes.
        again = reels.save_reel("MUSICreel02", "someone", "x", SPEECH, "ar", "m")
        assert again["id"] == marked["id"] and not reels.needs_signin(again["audio_url"])
    assert not reels.needs_signin(None) and not reels.needs_signin("")


def test_saves_once_skipped_as_not_playable_outside_can_be_picked_again(world, monkeypatch):
    from app import reels_worker

    _, a, _ = world
    with a:
        monkeypatch.setattr(reels_worker, "_listing", {"collection": "all", "at": 1.0, "posts": reels.tidy_listing(
            [{"code": "MUSICreel02"}, {"code": "SILENTreel3"}, {"code": "KEPTreel004"}])})
        reels.mark_outcome("MUSICreel02", reels.NOT_OUTSIDE)        # from before such reels were kept
        reels.mark_outcome("SILENTreel3", "nothing is said in it")
        reels.save_reel("KEPTreel004", "someone", "x", SPEECH, "ar", "m")
        posts = {p["code"]: p for p in reels_worker.listing()["posts"]}
        assert posts["MUSICreel02"]["skipped"] == "" and not posts["MUSICreel02"]["have"], "tickable again"
        assert posts["SILENTreel3"]["skipped"] == "nothing is said in it"
        assert posts["KEPTreel004"]["have"] and posts["KEPTreel004"]["skipped"] == ""


# ----- every collection, not only the few the Saved page draws -----

def test_collections_found_through_the_saves_join_the_ones_on_the_saved_page(world):
    _, a, _ = world
    with a:
        on_page = [{"path": "/learner/saved/arabic/17900000000000001/", "name": "Arabic\n12 posts"},
                   {"path": "/learner/", "name": "not a collection"}]
        named = {"17900000000000001": "Arabic 🇸🇦", "17900000000000002": "Funny", "17900000000000003": "", "x": "Nope"}
        before = [{"id": "17900000000000009", "name": "Old one", "path": "/learner/saved/old-one/17900000000000009/"}]
        got = reels.merge_collections(on_page, named, "Learner", before, complete=False)
        assert [(c["id"], c["name"]) for c in got] == [
            ("17900000000000001", "Arabic 🇸🇦"),   # the collection's own name, not the link's text
            ("17900000000000002", "Funny"),        # known only from the saves
            ("17900000000000009", "Old one"),      # not reached this time, so kept
        ]
        assert got[0]["path"] == "/learner/saved/arabic/17900000000000001/"
        assert got[1]["path"] == "/learner/saved/c/17900000000000002/", "a stand-in name in the address; Instagram goes by the number"
        # Every save was read: a collection that didn't turn up is gone.
        assert [c["id"] for c in reels.merge_collections(on_page, named, "learner", before, complete=True)] == [
            "17900000000000001", "17900000000000002"]
        # What comes out can be remembered and chosen, and gives the page to read.
        reels.remember_collections(got)
        state = reels.update(collection="17900000000000002")
        assert reels.saved_path(state, "learner") == "/learner/saved/c/17900000000000002/"


# ----- "Get random reels" was taken out (the owner: find reels on Instagram and save them instead) -----

def test_random_reels_are_gone(client, monkeypatch):
    monkeypatch.delenv("APS_DESKTOP", raising=False)
    assert "random" not in client.get("/api/reels").json()
    assert client.post("/api/reels/random", json={"count": 5}).status_code in (404, 405)
    assert not hasattr(reels, "RANDOM_WORDS") and not hasattr(reels, "pick_random")


# ----- saved collections shared with the phone through the library sync -----

def test_synced_collections_merge_like_the_phones():
    # The same cases as "two devices agree" in tests/js/igcollections.test.mjs: both must give this.
    phone = {"at": 100, "items": [{"id": "17900000000000001", "name": "Arabic"}, {"id": "17900000000000002", "name": "Cooking 🍲"}],
             "chosen": "17900000000000002", "chosen_at": 300}
    computer = {"at": 200, "items": [{"id": "17900000000000001", "name": "Arabic"}, {"id": "17900000000000003", "name": "Funny"}],
                "chosen": "17900000000000003", "chosen_at": 250}
    expected = {"at": 200, "items": computer["items"], "chosen": "all", "chosen_at": 300}
    assert reels.merge_synced_collections(phone, computer) == expected
    assert reels.merge_synced_collections(computer, phone) == expected
    assert reels.merge_synced_collections(expected, expected) == expected
    chose = {**phone, "chosen": "17900000000000001"}
    assert reels.merge_synced_collections(chose, computer)["chosen"] == "17900000000000001"
    assert reels.merge_synced_collections(computer, chose)["chosen"] == "17900000000000001"
    empty = {"at": 0, "items": [], "chosen": "all", "chosen_at": 0}
    assert reels.merge_synced_collections(empty, phone) == reels.clean_synced_collections(phone)
    assert reels.merge_synced_collections(phone, None) == reels.clean_synced_collections(phone)
    a = {"at": 5, "items": [{"id": "17900000000000001", "name": "😀"}]}
    b = {"at": 5, "items": [{"id": "17900000000000001", "name": "ﻻ"}]}
    assert reels.merge_synced_collections(a, b) == reels.merge_synced_collections(b, a)
    assert reels.merge_synced_collections(a, b)["items"][0]["name"] == "ﻻ", "the same pick JavaScript makes"
    # And the tidying, as in "anything odd becomes a tidy record".
    assert reels.clean_synced_collections([1, 2]) == empty
    assert reels.clean_synced_collections({
        "at": "12.9", "chosen": "17900000000000002", "chosen_at": -5,
        "items": [{"id": "17900000000000001", "name": "  Arabic \n comedy "}, {"id": "17900000000000002x"},
                  {"id": "17900000000000001", "name": "again"}, {"id": "12", "name": "too short"}, "nope",
                  {"id": "17900000000000003", "name": "x" * 90}],
    }) == {"at": 12, "chosen": "all", "chosen_at": 0,
           "items": [{"id": "17900000000000001", "name": "Arabic comedy"}, {"id": "17900000000000003", "name": "x" * 80}]}


def test_a_collection_whose_address_is_known_needs_no_username(world):
    # The owner's "Couldn't tell which Instagram account is signed in" (2026-12-09): the chosen collection's whole
    # address was known from the Saved page, so asking Instagram who is signed in was never needed for it.
    _drive, a, _b = world
    with a:
        reels.remember_collections(SAVED_LINKS)
        reels.update(collection="18012345678901234")

        def never():
            raise AssertionError("Instagram was asked who is signed in")

        assert reels.saved_path(reels.load(), never) == "/me.name/saved/arabic-comedy/18012345678901234/"
        reels.update(collection=reels.ALL_SAVED)
        assert reels.saved_path(reels.load(), lambda: "Learner") == "/learner/saved/all-posts/"


def test_the_signed_in_name_is_remembered_for_when_instagram_wont_say(world, monkeypatch):
    from app import reels_worker
    _drive, a, _b = world
    page = {"id": "4242", "name": "Learner"}
    monkeypatch.setattr(reels_worker, "_js", lambda window, script: page["id"] if script.endswith("userId()") else "")
    monkeypatch.setattr(reels_worker, "_ask", lambda window, script, seconds=30: page["name"])
    with a:
        assert reels_worker._username(None, "") == "learner"
        assert reels.load()["me"] == {"id": "4242", "name": "learner"}
        page["name"] = ""  # Instagram stops saying
        assert reels_worker._username(None, "") == "learner"
        page["id"] = "99"  # someone else signed in to the window: never the last account's name
        with pytest.raises(reels_worker.Stopped, match="Couldn't tell which Instagram account"):
            reels_worker._username(None, "")
        page["id"] = ""
        with pytest.raises(reels_worker.Stopped):
            reels_worker._username(None, "")
    for bad in ({"id": "x", "name": "learner"}, {"id": "1", "name": "no spaces allowed"}, "learner", None):
        assert reels._clean_me(bad) == {}


def test_before_any_name_is_remembered_the_saved_collections_say_whose_they_are(world, monkeypatch):
    # The owner after v0.90.0: nothing remembered yet, Instagram silent, but collections found on the Saved page
    # (their addresses hold his username) and others found only by the phone (no address).
    from app import reels_worker
    _drive, a, _b = world
    monkeypatch.setattr(reels_worker, "_js", lambda window, script: "4242" if script.endswith("userId()") else "")
    monkeypatch.setattr(reels_worker, "_ask", lambda window, script, seconds=30: "")
    with a:
        reels.remember_collections(SAVED_LINKS)
        assert reels_worker._username(None, "") == "me.name"
        assert reels.load()["me"] == {}, "a name not read from the page isn't remembered as that account's"
        reels.remember_username("99", "someone.else")  # another account has been seen in the window since
        assert reels.known_username("4242") == ""
        assert reels.known_username("99") == "someone.else"


def test_collections_found_on_one_device_reach_the_other(world):
    drive, a, b = world
    with a:
        reels.remember_collections(SAVED_LINKS)
        reels.update(collection="18012345678901234")
        assert reels.saved_path(reels.load(), "learner") == "/me.name/saved/arabic-comedy/18012345678901234/"
    a.sync(drive)
    r = b.sync(drive)
    assert r.merged.get("ig_collections") == 1
    with b:
        state = reels.load()
        assert [(c["id"], c["name"]) for c in state["collections"]] == [("18012345678901234", "Arabic comedy"), ("17900000000000001", "Collection 2")]
        assert state["collection"] == "18012345678901234"
        # B never saw the Saved page, so it goes to the collection by its number (Instagram corrects the rest).
        assert reels.saved_path(state, "learner") == "/learner/saved/c/18012345678901234/"
    assert not b.sync(drive).library_uploaded, "receiving the list must not send it back"
    # B chooses another collection later: A takes the choice and keeps its own page addresses.
    with b:
        reels.update(collection="17900000000000001")
        b_state = reels.load()
        b_state["collection_at"] += 5  # (so it is later than A's choice, made within the same second)
        reels.save(b_state)
    b.sync(drive)
    a.sync(drive)
    with a:
        state = reels.load()
        assert state["collection"] == "17900000000000001"
        assert state["collections"][0]["path"] == "/me.name/saved/arabic-comedy/18012345678901234/"


# ----- covers (web/js/reelcover.js): a small copy of each saved reel's picture -----

COVER = "data:image/jpeg;base64," + "A" * 3000


def _embed(media):
    """An embed page as Instagram writes it: the reel's details as JSON, written inside a JavaScript string."""
    import json
    return '<script>window.__additionalDataLoaded("extra",{"contextJSON":' + json.dumps(json.dumps({"context": {"media": media}})) + "});</script>"


def test_a_reels_cover_is_read_from_its_embed_page():
    assert reels.cover_from_embed(_embed({"display_url": "https://scontent-lax3-1.cdninstagram.com/v/t51/still.jpg?x=1"})) \
        == "https://scontent-lax3-1.cdninstagram.com/v/t51/still.jpg?x=1"
    assert reels.cover_from_embed(_embed({"thumbnail_src": "https://instagram.fsjc1-1.fna.fbcdn.net/a.jpg"})).endswith("/a.jpg")
    assert reels.cover_from_embed(_embed({"display_url": "https://evil.example/still.jpg"})) == "", "only Instagram's picture servers"
    assert reels.cover_from_embed("<html>no reel here</html>") == ""
    assert reels.cover_from_embed('"contextJSON":"not json') == ""


def test_reels_without_a_cover_get_one_kept_small(world):
    _, a, _ = world
    with a:
        ep = reels.save_reel("DdWrMMkitIL", "hamostreet1", "", SPEECH, "ar", "m")
        old = reels.save_reel("OlderReel12", "someone", "", SPEECH, "ar", "m")
        assert {r["code"] for r in reels.covers_missing()} == {"DdWrMMkitIL", "OlderReel12"}
        with db.session() as conn:
            before = conn.execute("SELECT updated_at FROM episodes WHERE id = ?", (ep["id"],)).fetchone()[0]
        reels.set_cover(ep["id"], COVER)
        with db.session() as conn:
            row = conn.execute("SELECT image, updated_at FROM episodes WHERE id = ?", (ep["id"],)).fetchone()
        assert row["image"] == COVER and row["updated_at"] > before, "a new cover is sent to the other devices"
        assert [r["code"] for r in reels.covers_missing()] == ["OlderReel12"]
        for bad in ("https://scontent.cdninstagram.com/a.jpg", "data:image/png;base64,AAAA", "data:image/jpeg;base64," + "A" * 20000):
            with pytest.raises(reels.ReelError):
                reels.set_cover(old["id"], bad)
        with pytest.raises(reels.ReelError):
            reels.set_cover(987654, COVER)
        again = reels.save_reel("DdWrMMkitIL", "hamostreet1", "new words", SPEECH, "ar", "m")
        with db.session() as conn:
            assert conn.execute("SELECT image FROM episodes WHERE id = ?", (again["id"],)).fetchone()[0] == COVER, \
                "hearing a reel again keeps its cover"


def test_a_cover_is_not_wiped_by_a_newer_record_without_one(world):
    drive, a, b = world
    with a:
        ep = reels.save_reel("DdWrMMkitIL", "hamostreet1", "", SPEECH, "ar", "m")
    a.sync(drive)
    b.sync(drive)
    with a:
        reels.set_cover(ep["id"], COVER)
    with b:  # meanwhile, before B has heard of the cover, the reel changes there (an older device, say)
        with db.session() as conn:
            conn.execute("UPDATE episodes SET title = 'Renamed on B' WHERE guid = 'DdWrMMkitIL'")
    b.sync(drive)
    a.sync(drive)
    b.sync(drive)
    for device in (a, b):
        with device:
            with db.session() as conn:
                row = conn.execute("SELECT title, image FROM episodes WHERE guid = 'DdWrMMkitIL'").fetchone()
            assert row["title"] == "Renamed on B" and row["image"] == COVER


# ----- a collection chosen right after the look for collections is listed from what that look read -----

def _posts(n, tag="P"):
    return [{"code": f"{tag}{i:08d}", "user": "some.creator", "caption": "hola", "video": True, "seconds": 20, "thumb": ""}
            for i in range(n)]


def test_what_the_walk_read_is_kept_tidy_and_small():
    walked = reels.walk_record({"all": _posts(90) + [{"code": "bad code!"}, "nonsense"],
                                "by": {"17900000000000001": _posts(3, "A"), "not-a-number": _posts(2), "17900000000000002": "x"},
                                "whole": {"17900000000000003": _posts(2, "C")}}, False, NOW)
    assert len(walked["all"]) == reels.LIST_LIMIT
    assert list(walked["lists"]) == ["17900000000000001"]
    assert [p["code"] for p in walked["whole"]["17900000000000003"]] == ["C00000000", "C00000001"]
    assert reels.walk_record(None, True, NOW) == {"at": NOW, "complete": True, "all": [], "lists": {}, "whole": {}}


def test_a_collection_is_listed_from_the_walk_only_when_the_walk_saw_all_of_it():
    w = reels.walk_record({"all": _posts(80), "by": {"17900000000000001": _posts(80, "A"), "17900000000000002": _posts(5, "B")},
                           "whole": {"17900000000000003": _posts(3, "C")}}, False, NOW)
    assert len(reels.from_walk(w, "17900000000000001", NOW + 60)) == 80
    assert len(reels.from_walk(w, "all", NOW + 60)) == 80
    assert len(reels.from_walk(w, "17900000000000003", NOW + 60)) == 3  # its own answer said it had no more
    assert reels.from_walk(w, "17900000000000002", NOW + 60) is None  # the walk stopped early: older ones may be missing
    done = reels.walk_record({"all": _posts(12), "by": {"17900000000000002": _posts(5, "B")}}, True, NOW)
    assert len(reels.from_walk(done, "17900000000000002", NOW + 60)) == 5
    assert reels.from_walk(done, "17900000000000009", NOW + 60) == []
    assert reels.from_walk(done, "all", NOW + reels.WALK_KEEP + 1) is None  # videos' addresses expire
    assert reels.from_walk({}, "all", NOW) is None


def test_the_phone_and_the_computer_trust_a_walk_for_as_long():
    from pathlib import Path

    phone = (Path(__file__).resolve().parents[1] / "mobile" / "src" / "js" / "reels-phone.js").read_text(encoding="utf-8")
    assert f"const WALK_KEEP = {reels.WALK_KEEP // 60} * 60;" in phone


def test_choosing_a_collection_just_walked_needs_no_instagram_window(world, monkeypatch):
    from app import reels_worker

    reels.remember_collections([{"id": "17900000000000001", "name": "Spanish comedy"}])
    reels.update(collection="17900000000000001")

    def no_window(*args, **kwargs):
        raise AssertionError("Instagram was opened again")

    monkeypatch.setattr(reels_worker, "_signed_in_window", no_window)
    monkeypatch.setattr(reels_worker, "_walked", reels.walk_record({"by": {"17900000000000001": _posts(4, "A")}}, True, NOW))
    monkeypatch.setattr(reels_worker.time, "time", lambda: NOW + 30)
    reels_worker._run_listing()
    assert reels_worker.status()["state"] == "done"
    assert [p["code"] for p in reels_worker.listing()["posts"]] == [f"A{i:08d}" for i in range(4)]


def test_the_walk_asks_names_alongside_and_keeps_the_posts():
    from app import reels_worker

    walk = reels_worker._WALK
    assert "asking.push(name(id))" in walk and "Promise.all(asking)" in walk  # names asked while the walk goes on
    assert "keep(t)" in walk and "w.whole[id]" in walk and "c.more_available===false" in walk
