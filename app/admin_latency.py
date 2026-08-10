import admin_metrics


def _events(context, kind=None, window_ms=60000):
    cutoff = context.now_ms() - int(window_ms or 0)
    return [event for event in context.runtime_events(kind, window_ms) if int(event.get("timestamp") or 0) >= cutoff]


def _duration_values(events):
    return [admin_metrics.clean_metric_number(event.get("durationMs")) or 0 for event in events]


def _latency_summary(values, max_1h=None, max_24h=None):
    return {
        "p50Ms": admin_metrics.percentile(values, 50),
        "p95Ms": admin_metrics.percentile(values, 95),
        "p99Ms": admin_metrics.percentile(values, 99),
        **({"max1hMs": max(max_1h or values or [0])} if max_1h is not None else {}),
        **({"max24hMs": max(max_24h or values or [0])} if max_24h is not None else {}),
    }


def latency_stats(context, operation_summary, websocket_summary, window_ms=60000):
    ranges = context.metric_ranges
    api_latencies = _duration_values(_events(context, "api_response", window_ms))
    static_latencies = _duration_values(_events(context, "static_response", window_ms))
    ws_latencies = websocket_summary.get("pings") or []
    board_latencies = [entry.get("durationMs") or 0 for entry in operation_summary["operations"]]
    api_24h = _duration_values(_events(context, "api_response", ranges["24h"]))
    static_24h = _duration_values(_events(context, "static_response", ranges["24h"]))
    return {
        "api": _latency_summary(api_latencies, max_1h=api_latencies, max_24h=api_24h),
        "websocket": _latency_summary(ws_latencies),
        "boardOperation": _latency_summary(board_latencies),
        "staticDelivery": _latency_summary(static_latencies, max_1h=static_latencies, max_24h=static_24h),
    }
