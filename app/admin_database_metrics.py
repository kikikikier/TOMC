import admin_metrics


def _events(context, kind=None, window_ms=60000):
    cutoff = context.now_ms() - int(window_ms or 0)
    return [event for event in context.runtime_events(kind, window_ms) if int(event.get("timestamp") or 0) >= cutoff]


def database_stats(context, window_ms=60000):
    db_size = context.admin_db_size()
    db_events = _events(context, "db_query", window_ms)
    source_events = _events(context, "board_source_io", window_ms)
    durations = [admin_metrics.clean_metric_number(event.get("durationMs")) or 0 for event in db_events]
    source_reads = [event for event in source_events if event.get("operation") == "read"]
    source_writes = [event for event in source_events if event.get("operation") == "write"]
    source_write_failures = [event for event in source_writes if not event.get("success")]
    source_invalid_reads = [event for event in source_reads if event.get("success") and event.get("formatValid") is False]
    source_invalid_writes = [event for event in source_writes if event.get("success") and event.get("formatValid") is False]
    source_format_errors = sum(
        admin_metrics.clean_metric_number(event.get("formatErrorCount")) or 0
        for event in source_events
        if event.get("success")
    )
    source_write_durations = [
        admin_metrics.clean_metric_number(event.get("durationMs")) or 0
        for event in source_writes
    ]
    source_bytes = sum(admin_metrics.clean_metric_number(event.get("bytes")) or 0 for event in source_events)
    return {
        "engine": "sqlite",
        "connections": 1 if db_size else 0,
        "queriesPerSec": admin_metrics.rate(len(db_events), window_ms),
        "p95QueryLatencyMs": admin_metrics.percentile(durations, 95),
        "errorsPerMin": 0,
        "slowQueriesPerMin": round(len([value for value in durations if value > 250]) / max(1, window_ms / 60000), 3),
        "databaseSizeBytes": db_size,
        "sqliteFileSizeBytes": db_size,
        "writeLockWaitsMin": 0,
        "writeDurationP95Ms": admin_metrics.percentile(durations, 95),
        "sourceReadsPerSec": admin_metrics.rate(len(source_reads), window_ms),
        "sourceWritesPerSec": admin_metrics.rate(len(source_writes), window_ms),
        "sourceWriteFailuresPerMin": round(len(source_write_failures) / max(1, window_ms / 60000), 3),
        "sourceWriteP95Ms": admin_metrics.percentile(source_write_durations, 95),
        "sourceBytesPerSec": round(source_bytes / max(1, window_ms / 1000), 3),
        "sourceInvalidReadsPerMin": round(len(source_invalid_reads) / max(1, window_ms / 60000), 3),
        "sourceInvalidWritesPerMin": round(len(source_invalid_writes) / max(1, window_ms / 60000), 3),
        "sourceFormatErrorsPerMin": round(source_format_errors / max(1, window_ms / 60000), 3),
        "backupAgeMs": None,
    }
