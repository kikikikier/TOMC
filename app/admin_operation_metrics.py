import admin_metrics
import diagnostics_store


def _events(context, kind=None, window_ms=60000):
    cutoff = context.now_ms() - int(window_ms or 0)
    return [event for event in context.runtime_events(kind, window_ms) if int(event.get("timestamp") or 0) >= cutoff]


def operation_log_entries(context, tool_entries, window_ms=60000):
    recent = []
    for entry in diagnostics_store.entries_since(tool_entries, window_ms, now_fn=context.now_ms):
        action = str(entry.get("action") or "")
        operation_type = str(entry.get("operationType") or "")
        if action != "operation" and not operation_type:
            continue
        metrics = entry.get("metrics") if isinstance(entry.get("metrics"), dict) else {}
        recent.append({
            "timestamp": entry.get("occurredAt") or entry.get("receivedAt") or context.now_ms(),
            "boardId": entry.get("projectId") or "",
            "userId": entry.get("clientId") or "",
            "sessionId": entry.get("clientId") or "",
            "operationType": operation_type or action,
            "operationSizeBytes": admin_metrics.clean_metric_number(metrics.get("operationSizeBytes")) or admin_metrics.clean_metric_number(metrics.get("sizeBytes")) or 0,
            "durationMs": admin_metrics.clean_metric_number(metrics.get("durationMs")) or admin_metrics.clean_metric_number(entry.get("latencyMs")) or 0,
            "success": (entry.get("status") or "ok") == "ok",
            "errorCode": None if (entry.get("status") or "ok") == "ok" else entry.get("status"),
        })
    for event in _events(context, "board_operation", window_ms):
        recent.append({
            "timestamp": event.get("timestamp") or context.now_ms(),
            "boardId": event.get("projectId") or "",
            "userId": event.get("clientId") or "",
            "sessionId": event.get("clientId") or "",
            "operationType": event.get("operationType") or "operation",
            "operationSizeBytes": admin_metrics.clean_metric_number(event.get("operationSizeBytes")) or 0,
            "durationMs": admin_metrics.clean_metric_number(event.get("durationMs")) or 0,
            "success": bool(event.get("success", True)),
            "errorCode": event.get("errorCode"),
        })
    return recent


def operation_stats(context, tool_entries, window_ms=60000):
    operations = operation_log_entries(context, tool_entries, window_ms)
    durations = [entry["durationMs"] for entry in operations]
    sizes = [entry["operationSizeBytes"] for entry in operations]
    failed = [entry for entry in operations if not entry["success"]]
    types = {}
    by_board = {}
    for entry in operations:
        operation_type = entry.get("operationType") or "operation"
        types[operation_type] = types.get(operation_type, 0) + 1
        board_id = entry.get("boardId") or ""
        if board_id:
            by_board[board_id] = by_board.get(board_id, 0) + 1
    return {
        "operations": operations,
        "opsPerSec": admin_metrics.rate(len(operations), window_ms),
        "autosavesPerSec": admin_metrics.rate(len([entry for entry in operations if entry.get("operationType") == "board_save"]), window_ms),
        "failedPerMin": round(len(failed) / max(1, window_ms / 60000), 3),
        "averageSizeBytes": admin_metrics.average(sizes),
        "p95DurationMs": admin_metrics.percentile(durations, 95),
        "p99DurationMs": admin_metrics.percentile(durations, 99),
        "topTypes": sorted(types.items(), key=lambda item: item[1], reverse=True)[:8],
        "opsPerBoard": {board_id: admin_metrics.rate(count, window_ms) for board_id, count in by_board.items()},
        "slowOperations": sorted(operations, key=lambda entry: entry.get("durationMs") or 0, reverse=True)[:8],
    }
