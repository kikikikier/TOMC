import json
import time


def json_size_bytes(value):
    return len(json.dumps(value, ensure_ascii=False).encode("utf-8"))


def _first_query_value(query, keys):
    if not isinstance(query, dict):
        return ""
    for key in keys:
        value = query.get(key)
        if isinstance(value, list):
            value = value[0] if value else ""
        if value:
            return str(value).strip()
    return ""


def share_id_from_query(query):
    return _first_query_value(query, ("shareId", "share", "board"))


def share_id_from_body(body):
    if not isinstance(body, dict):
        return ""
    return str(body.get("shareId") or body.get("share") or body.get("board") or "").strip()


def client_identity_from_query(query):
    return {
        "projectId": _first_query_value(query, ("projectId",)),
        "clientId": _first_query_value(query, ("clientId",)),
    }


def client_identity_from_body(body):
    if not isinstance(body, dict):
        return {"projectId": "", "clientId": ""}
    return {
        "projectId": str(body.get("projectId") or "").strip(),
        "clientId": str(body.get("clientId") or "").strip(),
    }


def valid_client_identity(identity):
    return bool(identity.get("projectId") and identity.get("clientId"))


def parse_int(value, default=0):
    try:
        return int(value or default)
    except (TypeError, ValueError):
        return default


class RealtimeGateway:
    def __init__(
        self,
        *,
        realtime,
        load_index_fn,
        save_index_fn,
        source_store,
        now_fn,
        event_recorder,
        time_fn=None,
    ):
        self.realtime = realtime
        self.load_index_fn = load_index_fn
        self.save_index_fn = save_index_fn
        self.source_store = source_store
        self.now_fn = now_fn
        self.event_recorder = event_recorder
        self.time_fn = time_fn or time.time

    def record_message_in(self, event_type, project_id, client_id, payload):
        self.event_recorder(
            "ws_message_in",
            projectId=project_id,
            clientId=client_id,
            eventType=event_type,
            bytesIn=json_size_bytes(payload),
        )

    def record_operation_in(self, project_id, client_id, operation):
        self.event_recorder(
            "ws_message_in",
            projectId=project_id,
            clientId=client_id,
            eventType="operation",
            bytesIn=json_size_bytes(operation),
        )

    def open_stream(self, context, client_id):
        channel_id = context["channelId"]
        project_id = context["projectId"]
        queue = self.realtime.register_client(channel_id, client_id)
        hello = self.realtime.sse_format("hello", self.realtime.snapshot(channel_id, project_id))
        return {"queue": queue, "hello": hello, "channelId": channel_id}

    def close_stream(self, context, connection):
        self.realtime.unregister_client(context["channelId"], connection)

    def handle_presence(self, context, client_id, body):
        return self.realtime.update_presence(context["channelId"], client_id, body, context["projectId"])

    def handle_leave(self, context, client_id, body):
        return self.realtime.remove_presence(context["channelId"], client_id, context["projectId"])

    def handle_lock(self, context, client_id, body):
        return self.realtime.update_object_lock(context["channelId"], client_id, body, context["projectId"])

    def find_project(self, index, project_id):
        for project in index.get("projects", []):
            if project.get("id") == project_id:
                return project
        return None

    def _not_found(self):
        return {"status": 404, "payload": None}

    def handle_operation(self, context, client_id, body, started_at=None):
        started = started_at if started_at is not None else self.time_fn()
        operation = body.get("operation") if isinstance(body, dict) else None
        if not isinstance(operation, dict):
            return {"status": 400, "payload": None}

        workspace_id = context["workspaceId"]
        project_id = context["projectId"]
        index = self.load_index_fn(workspace_id)
        project = self.find_project(index, project_id)
        if not project or project.get("template"):
            return self._not_found()

        source = body.get("source")
        if isinstance(source, str):
            conflict = self.persist_source_if_current(index, project, workspace_id, project_id, body, source)
            if conflict:
                return conflict

        operation_type = str(operation.get("type") or operation.get("operationType") or "operation")
        operation_size = json_size_bytes(operation)
        committed_operation = {**operation, "projectId": project_id, "clientId": client_id}
        channel_id = context["channelId"]
        payload = {
            "projectId": project_id,
            "clientId": client_id,
            "operation": committed_operation,
            "serverSeq": self.realtime.next_operation_seq(channel_id),
            "project": project,
        }
        self.realtime.broadcast(channel_id, "operation", payload, exclude=client_id)
        self.event_recorder(
            "board_operation",
            projectId=project_id,
            clientId=client_id,
            operationType=operation_type,
            operationSizeBytes=operation_size,
            durationMs=round((self.time_fn() - started) * 1000, 3),
            success=True,
        )
        return {"status": 200, "payload": {"ok": True, **payload}}

    def persist_source_if_current(self, index, project, workspace_id, project_id, body, source):
        base_updated_at = parse_int(body.get("baseUpdatedAt"))
        current_updated_at = parse_int(project.get("updatedAt"))
        if base_updated_at and current_updated_at and current_updated_at > base_updated_at:
            current_source = self.source_store.read(project_id, workspace_id)
            if current_source is None:
                return self._not_found()
            return {
                "status": 409,
                "payload": {
                    "ok": False,
                    "conflict": True,
                    "project": {**project, "source": current_source},
                },
            }

        if not self.source_store.write(project_id, workspace_id, source):
            return self._not_found()
        project["updatedAt"] = self.now_fn()
        index["currentId"] = project_id
        self.save_index_fn(index, workspace_id)
        return None
