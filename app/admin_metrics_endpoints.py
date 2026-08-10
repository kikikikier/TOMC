def query_value(query, key, default=""):
    values = query.get(key) if isinstance(query, dict) else None
    if isinstance(values, list):
        return values[0] if values else default
    return values if values is not None else default


def metric_range(query, metric_ranges, default="24h"):
    requested = query_value(query, "range", default)
    return requested if requested in metric_ranges else default


def current_payload(snapshot):
    return {"ok": True, "current": snapshot}


def history_payload(snapshot, query, metric_ranges):
    range_name = metric_range(query, metric_ranges)
    step = query_value(query, "step", "auto") or "auto"
    return {
        "ok": True,
        "range": range_name,
        "step": step,
        "history": snapshot["history"]["ranges"][range_name],
    }


def peaks_payload(snapshot, query, metric_ranges):
    range_name = metric_range(query, metric_ranges)
    return {"ok": True, "range": range_name, "peaks": snapshot["peaks"].get(range_name, {})}


def top_heavy_boards_payload(snapshot):
    return {"ok": True, "boards": snapshot["boardComplexity"]["topHeavyBoards"]}


def jobs_payload(snapshot):
    return {"ok": True, "jobs": snapshot["jobs"]}


def websocket_payload(snapshot):
    return {"ok": True, "websocket": snapshot["websocket"]}


def metrics_payload(path, query, snapshot_fn, metric_ranges):
    handlers = {
        "/admin/api/metrics/current": lambda snapshot: current_payload(snapshot),
        "/admin/api/metrics/history": lambda snapshot: history_payload(snapshot, query, metric_ranges),
        "/admin/api/metrics/peaks": lambda snapshot: peaks_payload(snapshot, query, metric_ranges),
        "/admin/api/metrics/boards/top-heavy": top_heavy_boards_payload,
        "/admin/api/metrics/jobs": jobs_payload,
        "/admin/api/metrics/websocket": websocket_payload,
    }
    handler = handlers.get(path)
    if not handler:
        return {"status": 404, "payload": {"ok": False, "error": "not_found"}}
    return {"status": 200, "payload": handler(snapshot_fn())}
