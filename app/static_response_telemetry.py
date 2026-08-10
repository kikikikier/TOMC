STATIC_RESPONSE_KIND = "static_response"


def response_event(
    *,
    method="",
    path="",
    status=200,
    started_at=None,
    now_fn=None,
    bytes_out=0,
    raw_bytes=0,
    gzip=False,
    cache_hit=False,
    cache_control="",
):
    return {
        "method": str(method or ""),
        "path": str(path or ""),
        "status": int(status or 0),
        "durationMs": _duration_ms(started_at, now_fn),
        "bytesOut": _non_negative_int(bytes_out),
        "rawBytes": _non_negative_int(raw_bytes),
        "gzip": bool(gzip),
        "cacheHit": bool(cache_hit),
        "cacheControl": str(cache_control or ""),
    }


def record(record_fn, **kwargs):
    return record_fn(STATIC_RESPONSE_KIND, **response_event(**kwargs))


def _duration_ms(started_at, now_fn):
    if started_at is None or now_fn is None:
        return 0
    return round((float(now_fn()) - float(started_at)) * 1000, 3)


def _non_negative_int(value):
    try:
        return max(0, int(value or 0))
    except (TypeError, ValueError):
        return 0
