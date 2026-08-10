import admin_metrics


def capacity_status(flat, latency, jobs, operation_summary):
    cpu_status = admin_metrics.status_from_threshold(flat.get("cpuPercent") or 0, 70, 90)
    memory_status = admin_metrics.status_from_threshold(flat.get("memoryPercent") or 0, 75, 90)
    disk_status = admin_metrics.status_from_threshold(flat.get("diskPercent") or 0, 80, 90)
    api_status = admin_metrics.status_from_threshold((latency.get("api") or {}).get("p95Ms") or 0, 300, 1000)
    websocket_status = admin_metrics.status_from_threshold((latency.get("websocket") or {}).get("p95Ms") or 0, 250, 1000)
    queue_status = admin_metrics.status_from_threshold((jobs.get("oldestQueuedJobAgeMs") or 0) / 1000, 60, 300)
    error_rate_percent = round(
        ((flat.get("errorsPerMin") or 0) / max(1, (operation_summary.get("opsPerSec") or 0) * 60)) * 100,
        3,
    )
    errors_status = admin_metrics.status_from_threshold(error_rate_percent, 1, 5)
    bottlenecks = [
        ("CPU", cpu_status),
        ("RAM", memory_status),
        ("Disk", disk_status),
        ("API latency", api_status),
        ("WebSocket latency", websocket_status),
        ("Queue", queue_status),
        ("Errors", errors_status),
    ]
    statuses = {
        "cpu": cpu_status,
        "memory": memory_status,
        "disk": disk_status,
        "api": api_status,
        "websocket": websocket_status,
        "queue": queue_status,
        "errors": errors_status,
    }
    return {
        "statuses": statuses,
        "overallStatus": admin_metrics.worst_status(*statuses.values()),
        "bottleneck": next((name for name, status in bottlenecks if status == "critical"), None) or next(
            (name for name, status in bottlenecks if status == "warning"),
            "No current bottleneck",
        ),
        "alerts": [
            {"name": name, "status": status}
            for name, status in bottlenecks
            if status in {"warning", "critical"}
        ],
        "errorRatePercent": error_rate_percent,
    }
