import admin_metrics


def _events(context, kind=None, window_ms=60000):
    cutoff = context.now_ms() - int(window_ms or 0)
    return [event for event in context.runtime_events(kind, window_ms) if int(event.get("timestamp") or 0) >= cutoff]


def websocket_stats(context, operation_summary, window_ms=60000):
    realtime = context.realtime_capacity_summary()
    incoming = _events(context, "ws_message_in", window_ms)
    broadcasts = _events(context, "ws_broadcast", window_ms)
    connects = _events(context, "ws_connect", window_ms)
    disconnects = _events(context, "ws_disconnect", window_ms)
    messages_out = sum(int(event.get("messagesOut") or 0) for event in broadcasts)
    bytes_out = sum(int(event.get("bytesOut") or 0) for event in broadcasts)
    messages_in = len(incoming)
    fanout = round(messages_out / max(1, len(operation_summary["operations"])), 2)
    return {
        "currentConnections": realtime["connections"],
        "activeBoards": realtime["activeBoards"],
        "usersOnline": realtime["usersOnline"],
        "queueDepth": realtime["queueDepth"],
        "queueCapacity": realtime["queueCapacity"],
        "messagesInSec": admin_metrics.rate(messages_in, window_ms),
        "messagesOutSec": admin_metrics.rate(messages_out, window_ms),
        "broadcastsSec": admin_metrics.rate(len(broadcasts), window_ms),
        "averageMessageSizeBytes": round(bytes_out / max(1, messages_out), 1),
        "reconnectsMin": round(len(connects) / max(1, window_ms / 60000), 3),
        "disconnectsMin": round(len(disconnects) / max(1, window_ms / 60000), 3),
        "failedUpgradesMin": 0,
        "messagesPerActiveUser": round(messages_out / max(1, realtime["usersOnline"]), 2),
        "messagesPerOpenBoard": round(messages_out / max(1, realtime["activeBoards"]), 2),
        "broadcastFanout": fanout,
        "pings": realtime["pings"],
        "boardUsers": realtime["boardUsers"],
    }
