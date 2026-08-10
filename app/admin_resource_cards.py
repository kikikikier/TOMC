import admin_metrics


def resource_card_groups(
    *,
    flat,
    peaks,
    app,
    disk,
    statuses,
    operation_summary,
    websocket_summary,
    users_online,
    active_sessions,
    errors_per_min,
    load_1m,
):
    cpu_status = statuses["cpu"]
    memory_status = statuses["memory"]
    disk_status = statuses["disk"]
    websocket_status = statuses["websocket"]
    error_status = statuses["errors"]
    runtime_cards = {
        "usersOnline": admin_metrics.metric_card(users_online, "", "ok", "Presence users or account sessions", admin_metrics.metric_peaks(peaks, "usersOnline"), precision=0),
        "activeSessions": admin_metrics.metric_card(active_sessions, "", "ok", "Admin + member sessions", admin_metrics.metric_peaks(peaks, "activeSessions"), precision=0),
        "openBoards": admin_metrics.metric_card(websocket_summary["activeBoards"], "", "ok", "Boards with active realtime state", admin_metrics.metric_peaks(peaks, "openBoards"), precision=0),
        "websocketConnections": admin_metrics.metric_card(websocket_summary["currentConnections"], "", websocket_status, "Realtime connections", admin_metrics.metric_peaks(peaks, "websocketConnections"), precision=0),
        "opsPerSec": admin_metrics.metric_card(operation_summary["opsPerSec"], "/s", "ok", "Board operations per second", admin_metrics.metric_peaks(peaks, "opsPerSec"), precision=3),
        "autosavesPerSec": admin_metrics.metric_card(operation_summary["autosavesPerSec"], "/s", "ok", "board_save operations", admin_metrics.metric_peaks(peaks, "autosavesPerSec"), precision=3),
        "errorsPerMin": admin_metrics.metric_card(errors_per_min, "/min", error_status, "Client errors + failed operations", admin_metrics.metric_peaks(peaks, "errorsPerMin"), precision=3),
    }
    return {
        "system": {
            "CPU": admin_metrics.metric_card(flat["cpuPercent"], "%", cpu_status, "Linux CPU usage", admin_metrics.metric_peaks(peaks, "cpuPercent")),
            "RAM": admin_metrics.metric_card(flat["memoryPercent"], "%", memory_status, "Host memory usage", admin_metrics.metric_peaks(peaks, "memoryPercent")),
            "Disk": admin_metrics.metric_card(flat["diskPercent"], "%", disk_status, disk.get("path") or "Project disk", admin_metrics.metric_peaks(peaks, "diskPercent")),
            "Load Average": admin_metrics.metric_card(load_1m, "", "ok", "1m load average", admin_metrics.metric_peaks(peaks, "load1m"), precision=2),
            "App Process Memory": admin_metrics.metric_card(flat["appMemoryMb"], "MB", "ok", f"pid {app.get('pid')}", admin_metrics.metric_peaks(peaks, "appMemoryMb")),
            "Uptime": admin_metrics.metric_card(app.get("uptimeMs") or 0, "ms", "ok", "Server process uptime", {}),
        },
        "runtime": runtime_cards,
        "websocket": {
            "connections": admin_metrics.metric_card(websocket_summary["currentConnections"], "", websocket_status, "Current realtime connections", admin_metrics.metric_peaks(peaks, "websocketConnections"), precision=0),
            "messagesInSec": admin_metrics.metric_card(websocket_summary["messagesInSec"], "/s", "ok", "Incoming realtime messages", {}, precision=3),
            "messagesOutSec": admin_metrics.metric_card(websocket_summary["messagesOutSec"], "/s", "ok", "Outgoing realtime messages", {}, precision=3),
            "broadcastsSec": admin_metrics.metric_card(websocket_summary["broadcastsSec"], "/s", "ok", "Broadcast events", {}, precision=3),
            "averageMessageSize": admin_metrics.metric_card(websocket_summary["averageMessageSizeBytes"], "bytes", "ok", "Average outbound message", {}, precision=1),
            "reconnectsMin": admin_metrics.metric_card(websocket_summary["reconnectsMin"], "/min", "ok", "Connect events", {}, precision=3),
            "disconnectsMin": admin_metrics.metric_card(websocket_summary["disconnectsMin"], "/min", "ok", "Disconnect events", {}, precision=3),
            "failedUpgradesMin": admin_metrics.metric_card(websocket_summary["failedUpgradesMin"], "/min", "ok", "Upgrade failures", {}, precision=3),
            "broadcastFanout": admin_metrics.metric_card(websocket_summary["broadcastFanout"], "x", "ok", "Outgoing messages per incoming op", {}, precision=2),
        },
        "operations": {
            "opsPerSec": runtime_cards["opsPerSec"],
            "peakOpsPerSec": admin_metrics.metric_card(admin_metrics.metric_peaks(peaks, "opsPerSec").get("24h", 0), "/s", "ok", "Peak operations/sec in 24h", {}, precision=3),
            "averageOperationSize": admin_metrics.metric_card(operation_summary["averageSizeBytes"], "bytes", "ok", "Average operation size", {}, precision=1),
            "p95Duration": admin_metrics.metric_card(operation_summary["p95DurationMs"], "ms", "ok", "P95 operation duration", {}, precision=1),
            "p99Duration": admin_metrics.metric_card(operation_summary["p99DurationMs"], "ms", "ok", "P99 operation duration", {}, precision=1),
            "failedPerMin": admin_metrics.metric_card(operation_summary["failedPerMin"], "/min", error_status, "Failed operations", {}, precision=3),
        },
    }
