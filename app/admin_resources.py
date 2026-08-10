import admin_database_metrics
import admin_board_complexity
import admin_capacity_status
import admin_job_metrics
import admin_latency
import admin_metrics
import admin_operation_metrics
import admin_realtime_metrics
import admin_resource_availability
import admin_resource_cards
import admin_resource_sample
import admin_traffic
import diagnostics_store


def collect_resource_snapshot(context):
    ranges = context.metric_ranges
    load_average = context.load_average()
    collected_at = context.now_ms()
    cpu = {"percent": context.cpu_usage_percent()}
    memory = context.memory_resources() or {}
    disk = context.disk_resources() or {}
    app = context.app_process_resources()
    processes = context.processes_by_uid()
    availability = admin_resource_availability.resource_availability(
        cpu=cpu,
        memory=memory,
        disk=disk,
        app=app,
        processes=processes,
        load_average=load_average,
    )
    tool_entries = context.read_tool_entries()
    client_errors = context.read_client_errors()
    operation_summary = admin_operation_metrics.operation_stats(context, tool_entries)
    websocket_summary = admin_realtime_metrics.websocket_stats(context, operation_summary)
    latency = admin_latency.latency_stats(context, operation_summary, websocket_summary)
    board_complexity = admin_board_complexity.board_complexity_stats(context, operation_summary, websocket_summary)
    jobs = admin_job_metrics.job_stats(context, tool_entries)
    database = admin_database_metrics.database_stats(context)
    traffic = admin_traffic.traffic_stats(context)
    counts = context.admin_counts()
    sample_metrics = admin_resource_sample.resource_sample_metrics(
        context=context,
        load_average=load_average,
        app=app,
        memory=memory,
        disk=disk,
        cpu=cpu,
        counts=counts,
        operation_summary=operation_summary,
        websocket_summary=websocket_summary,
        latency=latency,
        jobs=jobs,
        traffic=traffic,
        client_errors=client_errors,
    )
    flat = sample_metrics["flat"]
    users_online = sample_metrics["usersOnline"]
    active_sessions = sample_metrics["activeSessions"]
    errors_per_min = sample_metrics["errorsPerMin"]
    load_1m = sample_metrics["load1m"]
    samples = context.append_resource_history(collected_at, flat)
    peaks = admin_metrics.peaks_for_samples(samples, ranges, context.now_ms)
    history = admin_metrics.history_for_samples(samples, ranges, context.now_ms)
    capacity = admin_capacity_status.capacity_status(flat, latency, jobs, operation_summary)
    statuses = capacity["statuses"]
    cards = admin_resource_cards.resource_card_groups(
        flat=flat,
        peaks=peaks,
        app=app,
        disk=disk,
        statuses=statuses,
        operation_summary=operation_summary,
        websocket_summary=websocket_summary,
        users_online=users_online,
        active_sessions=active_sessions,
        errors_per_min=errors_per_min,
        load_1m=load_1m,
    )
    return {
        "ok": True,
        "collectedAt": collected_at,
        "sampleIntervalMs": context.resource_sample_interval_ms,
        "summary": {
            "question": "When will TOMC slow down, why, and what resource should scale?",
            "status": capacity["overallStatus"],
            "bottleneck": capacity["bottleneck"],
            "recommendation": "Scale the highlighted bottleneck first; if fanout climbs, optimize realtime broadcast before adding CPU.",
            "resourceAvailability": availability["status"],
            "estimatedSafeLoad": {
                "usersOnline": max(users_online, admin_metrics.metric_peaks(peaks, "usersOnline").get("24h", users_online)),
                "opsPerSec": max(operation_summary["opsPerSec"], admin_metrics.metric_peaks(peaks, "opsPerSec").get("24h", operation_summary["opsPerSec"])),
            },
        },
        "resourceAvailability": availability,
        "systemHealth": {
            "cards": cards["system"],
            "charts": {
                "cpuPercent": history["ranges"]["24h"]["series"]["cpuPercent"],
                "memoryPercent": history["ranges"]["24h"]["series"]["memoryPercent"],
                "diskPercent": history["ranges"]["24h"]["series"]["diskPercent"],
                "load1m": history["ranges"]["24h"]["series"]["load1m"],
            },
        },
        "tomcRuntime": {
            "cards": cards["runtime"],
            "counts": counts,
        },
        "websocket": {
            "cards": cards["websocket"],
            "derived": {
                "messagesPerActiveUser": websocket_summary["messagesPerActiveUser"],
                "messagesPerOpenBoard": websocket_summary["messagesPerOpenBoard"],
                "broadcastFanout": websocket_summary["broadcastFanout"],
            },
        },
        "operations": {
            "cards": cards["operations"],
            "topTypes": [{"type": key, "count": value} for key, value in operation_summary["topTypes"]],
            "slowOperations": operation_summary["slowOperations"],
        },
        "latency": latency,
        "boardComplexity": board_complexity,
        "jobs": jobs,
        "database": database,
        "traffic": traffic,
        "events": {
            "alerts": capacity["alerts"],
            "recentErrors": diagnostics_store.entries_since(client_errors, ranges["24h"], now_fn=context.now_ms)[-8:],
            "slowOperations": operation_summary["slowOperations"],
            "longJobs": jobs["longJobs"],
        },
        "debugProcesses": {
            "processesByUser": processes,
        },
        "history": history,
        "peaks": peaks,
        "cpu": cpu,
        "loadAverage": [round(value, 2) for value in load_average],
        "memory": memory or None,
        "disk": disk or None,
        "app": app,
        "processesByUser": processes,
    }
