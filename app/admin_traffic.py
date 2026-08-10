import admin_metrics


def _events(context, kind=None, window_ms=60000):
    return context.runtime_events(kind, window_ms)


def _bytes_in(event):
    return int(event.get("bytesIn") or 0)


def _bytes_out(event):
    return int(event.get("bytesOut") or event.get("bytes") or 0)


def traffic_stats(context, window_ms=60000):
    ranges = context.metric_ranges
    day_window = ranges.get("24h", window_ms)
    long_window = ranges.get("30d", day_window)
    now = context.now_ms()
    events = _events(context, None, long_window)
    recent = [event for event in events if int(event.get("timestamp") or 0) >= now - window_ms]
    day_events = [event for event in events if int(event.get("timestamp") or 0) >= now - day_window]
    static_events = [event for event in recent if event.get("kind") == "static_response"]
    all_static_events = [event for event in events if event.get("kind") == "static_response"]
    ws_sizes = [
        (float(event.get("bytesOut") or 0) / max(1, int(event.get("messagesOut") or 1)))
        for event in events
        if event.get("kind") == "ws_broadcast"
    ]
    api_responses = sorted(
        [event for event in events if event.get("kind") == "api_response"],
        key=_bytes_out,
        reverse=True,
    )[:8]
    static_responses = sorted(all_static_events, key=_bytes_out, reverse=True)[:8]
    static_gzip_events = [event for event in static_events if bool(event.get("gzip"))]
    static_hit_events = [event for event in static_events if bool(event.get("cacheHit"))]
    return {
        "ingressMbPerMin": round((sum(_bytes_in(event) for event in recent) / (1024 * 1024)) / max(1, window_ms / 60000), 3),
        "egressMbPerMin": round((sum(_bytes_out(event) for event in recent) / (1024 * 1024)) / max(1, window_ms / 60000), 3),
        "totalTraffic24hBytes": sum(_bytes_in(event) + _bytes_out(event) for event in day_events),
        "totalTraffic30dBytes": sum(_bytes_in(event) + _bytes_out(event) for event in events),
        "averageWsMessageSizeBytes": admin_metrics.average(ws_sizes),
        "largestApiResponses": api_responses,
        "largestStaticResponses": static_responses,
        "staticTransferredBytes": sum(_bytes_out(event) for event in static_events),
        "staticRawBytes": sum(int(event.get("rawBytes") or 0) for event in static_events),
        "staticGzipResponses": len(static_gzip_events),
        "staticCacheHitRate": round(len(static_hit_events) / max(1, len(static_events)), 3),
        "staticCompressionSavingsBytes": sum(max(0, int(event.get("rawBytes") or 0) - _bytes_out(event)) for event in static_gzip_events),
        "largestUploads": [],
        "largestExports": [],
    }
