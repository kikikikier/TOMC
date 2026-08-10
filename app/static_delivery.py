from email.utils import formatdate, parsedate_to_datetime
from urllib.parse import parse_qs
import mimetypes

import tomc_file_format


STATIC_IMMUTABLE_SECONDS = 31536000
STATIC_REVALIDATE_SECONDS = 3600
STATIC_COMPRESS_MIN_BYTES = 1024
STATIC_COMPRESSIBLE_TYPES = {
    "application/javascript",
    "application/json",
    "application/xml",
    "image/svg+xml",
    "text/css",
    "text/html",
    "text/javascript",
    "text/plain",
    "text/vnd.tomc",
    "text/xml",
}


def _file_stat(file_path):
    try:
        return file_path.stat()
    except OSError:
        return None


def static_etag(file_path):
    stat = _file_stat(file_path)
    if not stat:
        return ""
    return f'W/"{int(stat.st_mtime_ns):x}-{int(stat.st_size):x}"'


def static_last_modified(file_path):
    stat = _file_stat(file_path)
    if not stat:
        return ""
    return formatdate(stat.st_mtime, usegmt=True)


def request_accepts_gzip(headers):
    accepted = str((headers or {}).get("Accept-Encoding") or "").lower()
    return any(part.strip().split(";", 1)[0] == "gzip" for part in accepted.split(","))


def is_versioned_static_request(query):
    parsed = parse_qs(str(query or ""), keep_blank_values=True)
    return bool(parsed.get("v"))


def static_cache_control(file_path, query=""):
    suffix = file_path.suffix.lower()
    if suffix == ".html":
        return "no-store, max-age=0"
    if is_versioned_static_request(query):
        return f"public, max-age={STATIC_IMMUTABLE_SECONDS}, immutable"
    return f"public, max-age={STATIC_REVALIDATE_SECONDS}"


def static_content_type(file_path):
    tomc_type = tomc_file_format.content_type_for_path(file_path)
    if tomc_type:
        return tomc_type
    guessed = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
    if guessed == "application/javascript":
        return "text/javascript"
    return guessed


def should_gzip_static(file_path, content_type, size, headers):
    if file_path.suffix.lower() == ".html":
        return False
    if size < STATIC_COMPRESS_MIN_BYTES:
        return False
    if not request_accepts_gzip(headers):
        return False
    base_type = str(content_type or "").split(";", 1)[0].strip().lower()
    return base_type in STATIC_COMPRESSIBLE_TYPES


def client_static_validator_matches(headers, etag, last_modified):
    if etag and str((headers or {}).get("If-None-Match") or "").strip() == etag:
        return True
    raw_since = str((headers or {}).get("If-Modified-Since") or "").strip()
    if not raw_since or not last_modified:
        return False
    try:
        since = parsedate_to_datetime(raw_since)
        modified = parsedate_to_datetime(last_modified)
    except (TypeError, ValueError, IndexError, OverflowError):
        return False
    return since >= modified


def static_response_policy(file_path, headers=None, query=""):
    stat = _file_stat(file_path)
    size = int(stat.st_size) if stat else 0
    content_type = static_content_type(file_path)
    etag = static_etag(file_path)
    last_modified = static_last_modified(file_path)
    cache_control = static_cache_control(file_path, query)
    gzip_static = should_gzip_static(file_path, content_type, size, headers or {})
    return {
        "content_type": content_type,
        "cache_control": cache_control,
        "etag": etag,
        "last_modified": last_modified,
        "not_modified": client_static_validator_matches(headers or {}, etag, last_modified),
        "size": size,
        "gzip": gzip_static,
        "vary": "Accept-Encoding" if gzip_static else "",
    }
