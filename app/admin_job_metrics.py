import admin_metrics
import diagnostics_store


def job_stats(context, tool_entries, window_ms=60000):
    job_types = {
        "pdf_export",
        "png_export",
        "board_import",
        "board_snapshot",
        "formula_batch_recalculate",
        "latex_recognition",
        "latex-ocr",
        "ai_analysis",
        "serverless_task",
    }
    jobs = []
    for entry in diagnostics_store.entries_since(tool_entries, window_ms, now_fn=context.now_ms):
        action = str(entry.get("action") or "")
        tool = str(entry.get("tool") or "")
        operation_type = str(entry.get("operationType") or "")
        key = operation_type or action or tool
        if key not in job_types and tool not in job_types:
            continue
        metrics = entry.get("metrics") if isinstance(entry.get("metrics"), dict) else {}
        duration = admin_metrics.clean_metric_number(metrics.get("durationMs")) or admin_metrics.clean_metric_number(entry.get("latencyMs")) or 0
        jobs.append({
            "timestamp": entry.get("occurredAt") or entry.get("receivedAt") or context.now_ms(),
            "type": key,
            "status": entry.get("status") or "ok",
            "durationMs": duration,
            "projectId": entry.get("projectId") or "",
        })
    durations = [job["durationMs"] for job in jobs]
    failed = [job for job in jobs if job.get("status") != "ok"]
    return {
        "queueSize": 0,
        "jobsRunning": 0,
        "completedPerMin": round(len([job for job in jobs if job.get("status") == "ok"]) / max(1, window_ms / 60000), 3),
        "failedPerMin": round(len(failed) / max(1, window_ms / 60000), 3),
        "averageDurationMs": admin_metrics.average(durations),
        "p95DurationMs": admin_metrics.percentile(durations, 95),
        "oldestQueuedJobAgeMs": 0,
        "serverlessCallsMin": round(len([job for job in jobs if job.get("type") in {"ai_analysis", "serverless_task"}]) / max(1, window_ms / 60000), 3),
        "serverlessErrorsMin": round(len([job for job in failed if job.get("type") in {"ai_analysis", "serverless_task"}]) / max(1, window_ms / 60000), 3),
        "longJobs": sorted(jobs, key=lambda job: job.get("durationMs") or 0, reverse=True)[:8],
    }
