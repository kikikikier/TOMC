import diagnostics_store


def resource_sample_metrics(
    *,
    context,
    load_average,
    app,
    memory,
    disk,
    cpu,
    counts,
    operation_summary,
    websocket_summary,
    latency,
    jobs,
    traffic,
    client_errors,
):
    users_online = max(websocket_summary["usersOnline"], int(counts.get("accountSessions") or 0))
    active_sessions = int(counts.get("sessions") or 0) + int(counts.get("accountSessions") or 0)
    errors_per_min = round(
        len(diagnostics_store.entries_since(client_errors, 60000, now_fn=context.now_ms)) + operation_summary["failedPerMin"],
        3,
    )
    load_1m = float(load_average[0]) if load_average else 0
    flat = {
        "cpuPercent": cpu.get("percent") or 0,
        "memoryPercent": memory.get("percent") or 0,
        "diskPercent": disk.get("percent") or 0,
        "load1m": load_1m,
        "load5m": float(load_average[1]) if len(load_average) > 1 else 0,
        "load15m": float(load_average[2]) if len(load_average) > 2 else 0,
        "appMemoryMb": round((app.get("rssBytes") or 0) / (1024 * 1024), 3),
        "usersOnline": users_online,
        "activeSessions": active_sessions,
        "openBoards": websocket_summary["activeBoards"],
        "websocketConnections": websocket_summary["currentConnections"],
        "opsPerSec": operation_summary["opsPerSec"],
        "autosavesPerSec": operation_summary["autosavesPerSec"],
        "errorsPerMin": errors_per_min,
        "apiP50Ms": latency["api"]["p50Ms"],
        "apiP95Ms": latency["api"]["p95Ms"],
        "apiP99Ms": latency["api"]["p99Ms"],
        "wsP50Ms": latency["websocket"]["p50Ms"],
        "wsP95Ms": latency["websocket"]["p95Ms"],
        "wsP99Ms": latency["websocket"]["p99Ms"],
        "staticDeliveryP95Ms": latency["staticDelivery"]["p95Ms"],
        "queueSize": jobs["queueSize"],
        "jobsRunning": jobs["jobsRunning"],
        "jobsFailedPerMin": jobs["failedPerMin"],
        "ingressMbPerMin": traffic["ingressMbPerMin"],
        "egressMbPerMin": traffic["egressMbPerMin"],
    }
    return {
        "flat": flat,
        "usersOnline": users_online,
        "activeSessions": active_sessions,
        "errorsPerMin": errors_per_min,
        "load1m": load_1m,
    }
