import json


DEFAULT_MAX_JSON_BODY_BYTES = 16 * 1024 * 1024


class JsonBodyReadError(Exception):
    def __init__(self, status, payload, declared_bytes=0, bytes_in=0):
        super().__init__(payload.get("error") or "json_body_error")
        self.status = int(status)
        self.payload = dict(payload)
        self.declared_bytes = int(declared_bytes or 0)
        self.bytes_in = int(bytes_in or 0)


def max_body_bytes_from_env(value, default=DEFAULT_MAX_JSON_BODY_BYTES):
    try:
        parsed = int(value) if value is not None else int(default)
    except (TypeError, ValueError):
        return int(default)
    return parsed if parsed > 0 else int(default)


def read_json_body(headers, reader, max_bytes=DEFAULT_MAX_JSON_BODY_BYTES):
    size = _content_length(headers)
    if size == 0:
        return {"payload": {}, "bytesIn": 0}
    max_bytes = max_body_bytes_from_env(max_bytes)
    if size > max_bytes:
        raise JsonBodyReadError(
            413,
            {"ok": False, "error": "json_body_too_large", "maxBytes": max_bytes},
            declared_bytes=size,
            bytes_in=0,
        )

    raw = reader(size)
    if isinstance(raw, str):
        text = raw
        bytes_in = len(raw.encode("utf-8"))
    else:
        raw = raw or b""
        bytes_in = len(raw)
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            raise JsonBodyReadError(
                400,
                {"ok": False, "error": "invalid_json_encoding"},
                declared_bytes=size,
                bytes_in=bytes_in,
            )

    try:
        payload = json.loads(text)
    except json.JSONDecodeError:
        payload = {}
    return {"payload": payload, "bytesIn": bytes_in}


def _content_length(headers):
    raw = headers.get("content-length") if headers else None
    if raw in (None, ""):
        return 0
    try:
        size = int(raw)
    except (TypeError, ValueError):
        raise JsonBodyReadError(400, {"ok": False, "error": "invalid_content_length"})
    if size < 0:
        raise JsonBodyReadError(400, {"ok": False, "error": "invalid_content_length"}, declared_bytes=size)
    return size
