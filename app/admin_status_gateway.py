class AdminStatusGateway:
    def __init__(
        self,
        *,
        site_locked_fn,
        admin_counts_fn,
        resource_snapshot_fn,
        metrics_payload_fn,
        metric_ranges,
        pid_fn,
        now_ms_fn,
        started_at_ms,
        port,
        host,
    ):
        self.site_locked_fn = site_locked_fn
        self.admin_counts_fn = admin_counts_fn
        self.resource_snapshot_fn = resource_snapshot_fn
        self.metrics_payload_fn = metrics_payload_fn
        self.metric_ranges = metric_ranges
        self.pid_fn = pid_fn
        self.now_ms_fn = now_ms_fn
        self.started_at_ms = int(started_at_ms)
        self.port = port
        self.host = host

    @staticmethod
    def response(status, payload=None):
        return {"status": status, "payload": payload}

    def uptime_ms(self):
        return max(0, int(self.now_ms_fn()) - self.started_at_ms)

    def health(self):
        return self.response(200, {
            "ok": True,
            "siteLocked": self.site_locked_fn(),
            "counts": self.admin_counts_fn(),
            "server": {
                "pid": self.pid_fn(),
                "uptimeMs": self.uptime_ms(),
                "port": self.port,
                "host": self.host,
            },
        })

    def resources(self):
        return self.response(200, self.resource_snapshot_fn())

    def metrics(self, path, query):
        return self.metrics_payload_fn(path, query, self.resource_snapshot_fn, self.metric_ranges)
