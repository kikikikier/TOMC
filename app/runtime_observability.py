import threading


class RuntimeObservabilityStore:
    def __init__(
        self,
        now_fn,
        retention_ms,
        max_events,
        max_resource_samples,
        metrics_recorder=None,
    ):
        self.now_fn = now_fn
        self.retention_ms = int(retention_ms)
        self.max_events = int(max_events)
        self.max_resource_samples = int(max_resource_samples)
        self.metrics_recorder = metrics_recorder
        self.lock = threading.Lock()
        self.event_log = []
        self.resource_history = []
        self.cpu_sample = None

    def record_event(self, kind, **fields):
        event = {"kind": kind, "timestamp": self.now_fn(), **fields}
        cutoff = event["timestamp"] - self.retention_ms
        with self.lock:
            self.event_log.append(event)
            self._trim_events_locked(cutoff)
            return dict(event)

    def events(self, kind=None, window_ms=None):
        cutoff = self.now_fn() - int(window_ms or self.retention_ms)
        with self.lock:
            return [
                dict(event)
                for event in self.event_log
                if int(event.get("timestamp") or 0) >= cutoff and (not kind or event.get("kind") == kind)
            ]

    def update_cpu_sample(self, sample):
        with self.lock:
            previous = self.cpu_sample
            self.cpu_sample = dict(sample) if sample else None
            return dict(previous) if previous else None

    def append_resource_history(self, timestamp, metrics):
        sample = {"timestamp": timestamp, "metrics": dict(metrics or {})}
        if self.metrics_recorder:
            try:
                self.metrics_recorder(timestamp, dict(metrics or {}))
            except Exception:
                pass
        cutoff = timestamp - self.retention_ms
        with self.lock:
            self.resource_history.append(sample)
            self._trim_resource_history_locked(cutoff)
            return [self._copy_resource_sample(item) for item in self.resource_history]

    def _trim_events_locked(self, cutoff):
        while self.event_log and int(self.event_log[0].get("timestamp") or 0) < cutoff:
            self.event_log.pop(0)
        if len(self.event_log) > self.max_events:
            del self.event_log[: len(self.event_log) - self.max_events]

    def _trim_resource_history_locked(self, cutoff):
        while self.resource_history and int(self.resource_history[0].get("timestamp") or 0) < cutoff:
            self.resource_history.pop(0)
        if len(self.resource_history) > self.max_resource_samples:
            del self.resource_history[: len(self.resource_history) - self.max_resource_samples]

    @staticmethod
    def _copy_resource_sample(item):
        return {
            "timestamp": item.get("timestamp"),
            "metrics": dict(item.get("metrics") or {}),
        }
