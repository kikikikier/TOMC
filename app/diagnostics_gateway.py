class DiagnosticsGateway:
    def __init__(self, *, diagnostics_adapter, client_errors_path, tool_usage_path):
        self.diagnostics_adapter = diagnostics_adapter
        self.client_errors_path = client_errors_path
        self.tool_usage_path = tool_usage_path

    @staticmethod
    def response(status, payload=None):
        return {"status": status, "payload": payload}

    def recent_client_errors(self, query):
        return self.diagnostics_adapter.recent_client_errors(self.client_errors_path, query)

    def recent_tool_usage(self, query):
        return self.diagnostics_adapter.recent_tool_usage(self.tool_usage_path, query)

    def admin_readers(self):
        return {
            "client-errors": self.recent_client_errors,
            "tool-usage": self.recent_tool_usage,
        }

    def client_errors(self, query):
        return self.response(200, {"ok": True, "errors": self.recent_client_errors(query)})

    def append_client_error(self, body):
        if not isinstance(body, dict):
            return self.response(400)
        entry = self.diagnostics_adapter.append_client_error(self.client_errors_path, body)
        return self.response(201, {"ok": True, "error": entry})

    def tool_usage(self, query):
        return self.response(200, {"ok": True, "events": self.recent_tool_usage(query)})

    def append_tool_usage(self, body):
        if not isinstance(body, dict):
            return self.response(400)
        entry = self.diagnostics_adapter.append_tool_usage(self.tool_usage_path, body)
        return self.response(201, {"ok": True, "event": entry})
