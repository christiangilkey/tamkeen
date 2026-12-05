"""Minimal Google Drive v3 client for the hidden appDataFolder (and, for a teacher's file shared with a
class, one folder of My Drive that Tamkeen makes: app/classmedia.py)."""

from __future__ import annotations

import json
import os
from collections.abc import Callable
from pathlib import Path
from typing import Any, Protocol

import httpx

API = "https://www.googleapis.com/drive/v3"
UPLOAD = "https://www.googleapis.com/upload/drive/v3"
FIELDS = "id,name,size,modifiedTime,md5Checksum"
FOLDER_MIME = "application/vnd.google-apps.folder"


class DriveError(RuntimeError):
    pass


class Drive(Protocol):
    def list(self) -> list[dict[str, Any]]: ...
    def get(self, file_id: str) -> dict[str, Any]: ...
    def download(self, file_id: str) -> bytes: ...
    def download_to(self, file_id: str, dest: Path) -> None: ...
    def upload(self, name: str, data: bytes | Path, mime: str, file_id: str | None = None) -> dict[str, Any]: ...
    def delete(self, file_id: str) -> None: ...


class GoogleDrive:
    def __init__(self, token: Callable[[bool], str]) -> None:
        self._token = token
        self._client = httpx.Client(timeout=httpx.Timeout(120, connect=20), follow_redirects=True)

    def close(self) -> None:
        self._client.close()

    def _request(self, method: str, url: str, **kw: Any) -> httpx.Response:
        for attempt in range(2):
            headers = dict(kw.pop("headers", {}) or {})
            headers["Authorization"] = f"Bearer {self._token(attempt > 0)}"
            resp = self._client.request(method, url, headers=headers, **kw)
            if resp.status_code == 401 and attempt == 0:
                kw["headers"] = {k: v for k, v in headers.items() if k != "Authorization"}
                continue
            if resp.status_code >= 400:
                raise DriveError(f"Google Drive error {resp.status_code}: {resp.text[:300]}")
            return resp
        raise DriveError("Google Drive rejected the sign-in.")

    def list(self) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        token = None
        while True:
            params = {"spaces": "appDataFolder", "pageSize": 1000, "fields": f"nextPageToken,files({FIELDS})"}
            if token:
                params["pageToken"] = token
            data = self._request("GET", f"{API}/files", params=params).json()
            out.extend(data.get("files", []))
            token = data.get("nextPageToken")
            if not token:
                return out

    def get(self, file_id: str) -> dict[str, Any]:
        return self._request("GET", f"{API}/files/{file_id}", params={"fields": FIELDS}).json()

    def download(self, file_id: str) -> bytes:
        return self._request("GET", f"{API}/files/{file_id}", params={"alt": "media"}).content

    def revisions(self, file_id: str) -> list[dict[str, Any]]:
        """The older versions Drive keeps of a file (about 30 days of them): [{id, modifiedTime, size}]."""
        out: list[dict[str, Any]] = []
        token = None
        while True:
            params = {"pageSize": 200, "fields": "nextPageToken,revisions(id,modifiedTime,size)"}
            if token:
                params["pageToken"] = token
            data = self._request("GET", f"{API}/files/{file_id}/revisions", params=params).json()
            out.extend(data.get("revisions", []))
            token = data.get("nextPageToken")
            if not token:
                return out

    def download_revision(self, file_id: str, rev: str) -> bytes:
        return self._request("GET", f"{API}/files/{file_id}/revisions/{rev}", params={"alt": "media"}).content

    def download_to(self, file_id: str, dest: Path,
                    progress: Callable[[int, int | None], None] | None = None) -> None:
        tmp = dest.with_name(dest.name + ".part")
        headers = {"Authorization": f"Bearer {self._token(False)}"}
        with self._client.stream("GET", f"{API}/files/{file_id}", params={"alt": "media"}, headers=headers) as resp:
            if resp.status_code >= 400:
                raise DriveError(f"Google Drive download failed ({resp.status_code}).")
            length = resp.headers.get("content-length")
            total = int(length) if length and length.isdigit() else None
            done = 0
            with open(tmp, "wb") as fh:
                for chunk in resp.iter_bytes(1 << 16):
                    fh.write(chunk)
                    done += len(chunk)
                    if progress:
                        progress(done, total)
        os.replace(tmp, dest)

    def stream(self, file_id: str, range_header: str | None = None) -> httpx.Response:
        """Open a (partial) download for streaming; the caller must close the response."""
        headers = {"Authorization": f"Bearer {self._token(False)}"}
        if range_header:
            headers["Range"] = range_header
        req = self._client.build_request("GET", f"{API}/files/{file_id}", params={"alt": "media"}, headers=headers)
        resp = self._client.send(req, stream=True)
        if resp.status_code >= 400:
            resp.close()
            raise DriveError(f"Google Drive download failed ({resp.status_code}).")
        return resp

    def upload(self, name: str, data: bytes | Path, mime: str, file_id: str | None = None) -> dict[str, Any]:
        meta: dict[str, Any] = {"name": name}
        if file_id is None:
            meta["parents"] = ["appDataFolder"]
        if isinstance(data, Path):
            return self._upload_resumable(meta, data, mime, file_id)
        boundary = "aps-boundary-7f3c"
        body = (
            f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{json.dumps(meta)}\r\n"
            f"--{boundary}\r\nContent-Type: {mime}\r\n\r\n"
        ).encode("utf-8") + data + f"\r\n--{boundary}--".encode("ascii")
        url = f"{UPLOAD}/files" + (f"/{file_id}" if file_id else "")
        resp = self._request("PATCH" if file_id else "POST", url, params={"uploadType": "multipart", "fields": FIELDS},
                             content=body, headers={"Content-Type": f"multipart/related; boundary={boundary}"})
        return resp.json()

    def _upload_resumable(self, meta: dict[str, Any], path: Path, mime: str, file_id: str | None) -> dict[str, Any]:
        url = f"{UPLOAD}/files" + (f"/{file_id}" if file_id else "")
        size = path.stat().st_size
        start = self._request("PATCH" if file_id else "POST", url,
                              params={"uploadType": "resumable", "fields": FIELDS},
                              json=meta if not file_id else {},
                              headers={"X-Upload-Content-Type": mime, "X-Upload-Content-Length": str(size)})
        session_url = start.headers["Location"]
        def chunks():
            with open(path, "rb") as fh:
                while block := fh.read(1 << 20):
                    yield block

        resp = self._client.put(session_url, content=chunks(),
                                headers={"Content-Type": mime, "Content-Length": str(size)},
                                timeout=httpx.Timeout(None, connect=20))
        if resp.status_code >= 400:
            raise DriveError(f"Google Drive upload failed ({resp.status_code}): {resp.text[:200]}")
        return resp.json()

    def delete(self, file_id: str) -> None:
        self._request("DELETE", f"{API}/files/{file_id}")

    # ---- outside the app folder: a teacher's file shared with a class (app/classmedia.py) ----
    # These need Google's drive.file permission (only the files Tamkeen itself makes in My Drive).

    def folder(self, name: str) -> str:
        """The id of the folder `name` in My Drive that Tamkeen made, made now if there is none."""
        q = f"name = '{name}' and mimeType = '{FOLDER_MIME}' and trashed = false and 'root' in parents"
        found = self._request("GET", f"{API}/files", params={"q": q, "spaces": "drive", "fields": "files(id)", "pageSize": 1}).json()
        if found.get("files"):
            return str(found["files"][0]["id"])
        made = self._request("POST", f"{API}/files", params={"fields": "id"}, json={"name": name, "mimeType": FOLDER_MIME})
        return str(made.json()["id"])

    def upload_into(self, parent: str, name: str, path: Path, mime: str) -> dict[str, Any]:
        """Upload a file from this computer into a folder of My Drive."""
        return self._upload_resumable({"name": name, "parents": [parent]}, path, mime, None)

    def copy_into(self, file_id: str, parent: str, name: str) -> dict[str, Any]:
        """Copy a file (one in the app folder too) into a folder of My Drive."""
        return self._request("POST", f"{API}/files/{file_id}/copy", params={"fields": FIELDS},
                             json={"name": name, "parents": [parent]}).json()

    def share_with_link(self, file_id: str) -> None:
        """Anyone with the link may open it (it isn't listed or searchable anywhere)."""
        self._request("POST", f"{API}/files/{file_id}/permissions", params={"fields": "id"},
                      json={"role": "reader", "type": "anyone", "allowFileDiscovery": False})

    def stop_link(self, file_id: str) -> None:
        """Take the link sharing back. Already gone (or the file deleted): nothing to do."""
        try:
            self._request("DELETE", f"{API}/files/{file_id}/permissions/anyoneWithLink")
        except DriveError as exc:
            if "error 404" not in str(exc):
                raise
