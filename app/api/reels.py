"""Reels: the choices on the Reels page, starting a batch, and how it is going."""

from __future__ import annotations

import base64
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from .. import db, languages, reels, reels_worker, sync, transcriber

router = APIRouter(prefix="/reels", tags=["reels"])


def _view() -> dict[str, Any]:
    state = reels.load()
    lang = languages.study()
    return {
        "mode": state["mode"], "mine": state["mine"], "selected": state["selected"],
        "collections": [{"id": c["id"], "name": c["name"]} for c in state["collections"]], "collection": state["collection"],
        "popular": reels.popular_creators(state, lang)[:20],
        "language": lang, "language_name": languages.LANGUAGES.get(lang, lang),
        "available": reels_worker.available(), "model_ready": bool(db.get_setting("model_size")) or transcriber.cloud.config() is not None,
        "status": reels_worker.status(),
    }


@router.get("")
def get_reels() -> dict[str, Any]:
    return _view()


class Choices(BaseModel):
    mode: str | None = None
    add: str | None = None
    remove: str | None = None
    selected: list[str] | None = None
    collection: str | None = None


@router.put("/choices")
def set_choices(body: Choices) -> dict[str, Any]:
    try:
        reels.update(body.mode, body.add, body.remove, body.selected, body.collection)
    except reels.ReelError as exc:
        raise HTTPException(400, str(exc)) from exc
    return _view()


class Batch(BaseModel):
    count: int = 10


@router.post("/batch")
def start_batch(body: Batch) -> dict[str, Any]:
    try:
        return reels_worker.start(max(1, min(body.count, 30)))
    except reels.ReelError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/collections")
def find_collections() -> dict[str, Any]:
    """Read the names of the user's saved collections from their Instagram Saved page (needs the window)."""
    try:
        return reels_worker.start_collections()
    except reels.ReelError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.get("/saved")
def saved_listing() -> dict[str, Any]:
    """The posts of the saved collection last looked at, for ticking."""
    return reels_worker.listing()


class ListIn(BaseModel):
    collection: str = reels.ALL_SAVED


@router.post("/saved/list")
def list_saved(body: ListIn) -> dict[str, Any]:
    """Look at one saved collection on Instagram and list what is in it (needs the window)."""
    try:
        return reels_worker.start_listing(body.collection)
    except reels.ReelError as exc:
        raise HTTPException(400, str(exc)) from exc


class SendIn(BaseModel):
    codes: list[str]


@router.post("/saved/send")
def send_saved(body: SendIn) -> dict[str, Any]:
    """Listen to exactly the ticked reels and keep them."""
    try:
        return reels_worker.start_selected(body.codes)
    except reels.ReelError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.get("/thumb")
def thumb(u: str) -> Response:
    """A reel's small picture for the picking list. Instagram's picture servers refuse to show
    pictures inside other pages, so the app fetches the picture itself and hands it on."""
    if not reels.thumb_allowed(u):
        raise HTTPException(400, "Not an Instagram picture.")
    try:
        r = httpx.get(u, timeout=httpx.Timeout(20, connect=10), follow_redirects=False, headers={"User-Agent": "Mozilla/5.0"})
    except httpx.HTTPError as exc:
        raise HTTPException(502, "Couldn't fetch the picture.") from exc
    kind = r.headers.get("content-type", "")
    if r.status_code != 200 or not kind.startswith("image/") or len(r.content) > 3_000_000:
        raise HTTPException(404, "No picture.")
    return Response(r.content, media_type=kind, headers={"Cache-Control": "private, max-age=3600"})


# Covers for saved reels (web/js/reelcover.js): which reels have none, each one's picture as Instagram's embed page
# shows it (the page shrinks it), and keeping the small copy.
@router.get("/covers/missing")
def covers_missing() -> list[dict[str, Any]]:
    return reels.covers_missing()


@router.get("/cover-source/{code}")
def cover_source(code: str) -> dict[str, str]:
    """The reel's picture from its public embed page, whole, as a data: address ("" when the page has none)."""
    if not reels.valid_code(code):
        raise HTTPException(400, "That doesn't look like a reel.")
    agent = {"User-Agent": "Mozilla/5.0"}
    try:
        page = httpx.get(reels.embed_url(code) + "captioned/", timeout=httpx.Timeout(20, connect=10), follow_redirects=True,
                         headers=agent)
        if page.status_code == 404:
            return {"src": ""}
        if page.status_code != 200:
            raise HTTPException(502, f"Instagram answered with an error ({page.status_code}).")
        address = reels.cover_from_embed(page.text)
        if not address:
            return {"src": ""}
        pic = httpx.get(address, timeout=httpx.Timeout(20, connect=10), follow_redirects=False, headers=agent)
    except httpx.HTTPError as exc:
        raise HTTPException(502, "Couldn't reach Instagram.") from exc
    kind = pic.headers.get("content-type", "").split(";")[0].strip()
    if pic.status_code != 200 or not kind.startswith("image/") or len(pic.content) > 3_000_000:
        return {"src": ""}
    return {"src": f"data:{kind};base64,{base64.b64encode(pic.content).decode('ascii')}"}


class CoverIn(BaseModel):
    image: str = Field("", max_length=reels.COVER_MAX)


@router.put("/{ep_id}/cover")
def put_cover(ep_id: int, body: CoverIn) -> dict[str, bool]:
    try:
        reels.set_cover(ep_id, body.image)
    except reels.ReelError as exc:
        raise HTTPException(400, str(exc)) from exc
    sync.request()  # (the Library isn't redrawn for each one: the covers show the next time it is)
    return {"ok": True}


@router.post("/cancel")
def cancel_batch() -> dict[str, Any]:
    reels_worker.cancel()
    return reels_worker.status()
