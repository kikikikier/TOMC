from pathlib import Path
from urllib.parse import unquote
import mimetypes


ADMIN_STATIC_CACHE_CONTROL = "no-store, max-age=0"


def resolve_response(root_dir, request_path):
    root = Path(root_dir).resolve()
    clean = unquote(str(request_path or "").replace("/admin_static/", "", 1).lstrip("/") or "admin.html")
    file_path = (root / clean).resolve()
    if root not in file_path.parents and file_path != root:
        return {"status": 403, "clean": clean}
    if not file_path.exists() or not file_path.is_file():
        return {"status": 404, "clean": clean}
    return {
        "status": 200,
        "clean": clean,
        "path": file_path,
        "contentType": content_type_for(file_path),
        "cacheControl": ADMIN_STATIC_CACHE_CONTROL,
        "size": file_path.stat().st_size,
    }


def content_type_for(file_path):
    guessed = mimetypes.guess_type(Path(file_path).name)[0] or "application/octet-stream"
    if guessed == "application/javascript":
        return "text/javascript"
    return guessed
