from queue import Empty, Full, Queue
import json
import math
import re
import threading


def _default_clean_number(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    return round(number, 3)


class RealtimeServer:
    def __init__(
        self,
        *,
        now_fn,
        event_recorder,
        safe_workspace_id,
        ttl_ms=30000,
        lock_ttl_ms=120000,
        queue_max_size=120,
    ):
        self.now_fn = now_fn
        self.event_recorder = event_recorder
        self.safe_workspace_id = safe_workspace_id
        self.ttl_ms = ttl_ms
        self.lock_ttl_ms = lock_ttl_ms
        self.queue_max_size = queue_max_size
        self.lock = threading.RLock()
        self.clients = {}
        self.presence = {}
        self.object_locks = {}
        self.operation_seq = {}
        self.connection_seq = 0

    def reset(self):
        with self.lock:
            self.clients.clear()
            self.presence.clear()
            self.object_locks.clear()
            self.operation_seq.clear()
            self.connection_seq = 0

    def _prune_inactive_channels(self):
        for channel_id in list(self.operation_seq.keys()):
            if not self.clients.get(channel_id) and not self.presence.get(channel_id) and not self.object_locks.get(channel_id):
                self.operation_seq.pop(channel_id, None)

    def channel_id(self, workspace_id, project_id):
        workspace = self.safe_workspace_id(workspace_id)
        project = str(project_id or "").strip()
        return f"{workspace}\x1f{project}"

    def public_project_id(self, channel_id, public_project_id=None):
        if public_project_id:
            return str(public_project_id)
        text = str(channel_id or "")
        return text.rsplit("\x1f", 1)[-1]

    def payload(self, event_type, data):
        return {"type": event_type, **data, "sentAt": self.now_fn()}

    def sse_format(self, event_type, data):
        raw = json.dumps(self.payload(event_type, data), ensure_ascii=False)
        return f"event: {event_type}\ndata: {raw}\n\n".encode("utf-8")

    def cleanup(self):
        cutoff = self.now_fn()
        removed = []
        lock_changed_channels = set()
        with self.lock:
            for channel_id, clients in list(self.presence.items()):
                stale_clients = [
                    client_id
                    for client_id, client in clients.items()
                    if cutoff - int(client.get("lastSeen") or 0) > self.ttl_ms
                ]
                for client_id in stale_clients:
                    clients.pop(client_id, None)
                    removed.append((channel_id, client_id))
                if not clients:
                    self.presence.pop(channel_id, None)

            for channel_id, locks in list(self.object_locks.items()):
                stale_locks = [
                    object_id
                    for object_id, lock in locks.items()
                    if cutoff - int(lock.get("updatedAt") or 0) > self.lock_ttl_ms
                ]
                for object_id in stale_locks:
                    locks.pop(object_id, None)
                    lock_changed_channels.add(channel_id)
                if not locks:
                    self.object_locks.pop(channel_id, None)
            self._prune_inactive_channels()

        for channel_id, client_id in removed:
            project_id = self.public_project_id(channel_id)
            self.broadcast(channel_id, "leave", {"projectId": project_id, "clientId": client_id})
        for channel_id in lock_changed_channels:
            project_id = self.public_project_id(channel_id)
            self.broadcast(channel_id, "locks", self.snapshot(channel_id, project_id))

    def snapshot(self, channel_id, public_project_id=None):
        self.cleanup()
        public_id = self.public_project_id(channel_id, public_project_id)
        with self.lock:
            return {
                "projectId": public_id,
                "clients": list(self.presence.get(channel_id, {}).values()),
                "locks": dict(self.object_locks.get(channel_id, {})),
            }

    def register_client(self, channel_id, client_id):
        queue = Queue(maxsize=self.queue_max_size)
        with self.lock:
            self.connection_seq += 1
            connection_id = f"{client_id}:{self.now_fn()}:{self.connection_seq}"
            queue.tomc_connection_id = connection_id
            queue.tomc_client_id = client_id
            self.clients.setdefault(channel_id, {})[connection_id] = {
                "clientId": client_id,
                "queue": queue,
            }
        self.event_recorder("ws_connect", projectId=self.public_project_id(channel_id), clientId=client_id)
        return queue

    def unregister_client(self, channel_id, connection):
        connection_id = getattr(connection, "tomc_connection_id", None)
        client_id = getattr(connection, "tomc_client_id", None) or str(connection or "")
        with self.lock:
            clients = self.clients.get(channel_id)
            if clients:
                if connection_id:
                    clients.pop(connection_id, None)
                else:
                    for key, entry in list(clients.items()):
                        entry_client_id = entry.get("clientId") if isinstance(entry, dict) else key
                        if key == client_id or entry_client_id == client_id:
                            clients.pop(key, None)
                if not clients:
                    self.clients.pop(channel_id, None)
            self._prune_inactive_channels()
        self.event_recorder("ws_disconnect", projectId=self.public_project_id(channel_id), clientId=client_id)

    def broadcast(self, channel_id, event_type, data, exclude=None):
        message = self.sse_format(event_type, data)
        with self.lock:
            clients = list(self.clients.get(channel_id, {}).items())
        sent = 0
        for connection_id, entry in clients:
            client_id = entry.get("clientId") if isinstance(entry, dict) else connection_id
            queue = entry.get("queue") if isinstance(entry, dict) else entry
            if client_id == exclude:
                continue
            try:
                queue.put_nowait(message)
            except Full:
                try:
                    queue.get_nowait()
                except Empty:
                    pass
                try:
                    queue.put_nowait(message)
                except Full:
                    pass
            sent += 1
        self.event_recorder(
            "ws_broadcast",
            projectId=self.public_project_id(channel_id),
            eventType=event_type,
            messagesOut=sent,
            bytesOut=sent * len(message),
            fanout=sent,
        )

    def next_operation_seq(self, channel_id):
        with self.lock:
            seq = int(self.operation_seq.get(channel_id) or 0) + 1
            self.operation_seq[channel_id] = seq
            return seq

    def capacity_summary(self, clean_number=None):
        clean = clean_number or _default_clean_number
        self.cleanup()
        with self.lock:
            connections = sum(len(clients) for clients in self.clients.values())
            channels = set(self.clients.keys()) | set(self.presence.keys())
            client_ids = set()
            queue_depth = 0
            queue_capacity = 0
            board_users = {}
            pings = []
            for channel_id, clients in self.clients.items():
                for entry in clients.values():
                    client_ids.add(entry.get("clientId") if isinstance(entry, dict) else "")
                    queue = entry.get("queue") if isinstance(entry, dict) else None
                    if queue:
                        queue_depth += queue.qsize()
                        queue_capacity += getattr(queue, "maxsize", 0) or 0
            for channel_id, clients in self.presence.items():
                board_id = self.public_project_id(channel_id)
                board_users[board_id] = len(clients)
                for client in clients.values():
                    client_ids.add(client.get("clientId") or "")
                    ping = clean(client.get("ping"))
                    if ping is not None:
                        pings.append(ping)
        return {
            "connections": connections,
            "activeBoards": len(channels),
            "usersOnline": len([client_id for client_id in client_ids if client_id]),
            "queueDepth": queue_depth,
            "queueCapacity": queue_capacity,
            "boardUsers": board_users,
            "pings": pings,
        }

    def cursor_signature(self, cursor):
        if not isinstance(cursor, dict):
            return None
        try:
            x = float(cursor.get("x"))
            y = float(cursor.get("y"))
        except (TypeError, ValueError):
            return None
        if not math.isfinite(x) or not math.isfinite(y):
            return None
        return {"x": round(x, 2), "y": round(y, 2)}

    def awareness_signature(self, client):
        if not isinstance(client, dict):
            return ""
        value = {
            "name": client.get("name") or "",
            "avatar": client.get("avatar") or "",
            "color": client.get("color") or "",
            "cursor": self.cursor_signature(client.get("cursor")),
            "selection": client.get("selection") if isinstance(client.get("selection"), list) else [],
            "editing": client.get("editing"),
            "inkDraft": client.get("inkDraft"),
            "ping": client.get("ping"),
        }
        return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))

    def normalize_attention_ping(self, value):
        if value is None or not isinstance(value, dict):
            return None
        try:
            x = float(value.get("x"))
            y = float(value.get("y"))
        except (TypeError, ValueError):
            return None
        if not math.isfinite(x) or not math.isfinite(y):
            return None
        ping_id = str(value.get("id") or "").strip()[:96]
        if not ping_id:
            return None
        now = self.now_fn()
        try:
            created_at = int(value.get("createdAt") or now)
        except (TypeError, ValueError):
            created_at = now
        try:
            expires_at = int(value.get("expiresAt") or created_at + 2800)
        except (TypeError, ValueError):
            expires_at = created_at + 2800
        expires_at = max(now, min(expires_at, now + 3000))
        return {
            "id": ping_id,
            "x": round(x, 2),
            "y": round(y, 2),
            "createdAt": created_at,
            "expiresAt": expires_at,
        }

    def normalize_ink_draft(self, value):
        if value is None or not isinstance(value, dict):
            return None
        points = value.get("points")
        if not isinstance(points, list):
            return None
        clean_points = []
        for point in points[:120]:
            if not isinstance(point, list) or len(point) < 2:
                continue
            try:
                x = float(point[0])
                y = float(point[1])
            except (TypeError, ValueError):
                continue
            clean_points.append([round(x, 2), round(y, 2)])
        if not clean_points:
            return None
        color = str(value.get("color") or "#1f2937").strip()[:24]
        try:
            width = max(1, min(32, float(value.get("width") or 5)))
        except (TypeError, ValueError):
            width = 5
        return {"color": color, "width": width, "points": clean_points}

    def update_presence(self, channel_id, client_id, body, public_project_id=None):
        self.cleanup()
        public_id = self.public_project_id(channel_id, public_project_id or body.get("projectId"))
        name = str(body.get("name") or "Guest").strip()[:40] or "Guest"
        avatar = str(body.get("avatar") or "").strip()[:24]
        color = str(body.get("color") or "#0B7F7A").strip()[:24]
        now = self.now_fn()
        with self.lock:
            clients = self.presence.setdefault(channel_id, {})
            existing = clients.get(client_id, {})
            previous_signature = self.awareness_signature(existing)
            client = {
                **existing,
                "projectId": public_id,
                "clientId": client_id,
                "name": name,
                "avatar": avatar,
                "color": color,
                "cursor": body.get("cursor"),
                "selection": body.get("selection") if isinstance(body.get("selection"), list) else [],
                "editing": body.get("editing"),
                "inkDraft": self.normalize_ink_draft(body.get("inkDraft")),
                "ping": self.normalize_attention_ping(body.get("ping")),
                "lastSeen": now,
            }
            changed = previous_signature != self.awareness_signature(client)
            clients[client_id] = client
        if changed:
            self.broadcast(channel_id, "presence", {"projectId": public_id, "client": client}, exclude=client_id)
        return {"ok": True, "projectId": public_id, "clientId": client_id, "updatedAt": now, "changed": changed}

    def remove_presence(self, channel_id, client_id, public_project_id=None):
        public_id = self.public_project_id(channel_id, public_project_id)
        with self.lock:
            clients = self.presence.get(channel_id)
            if clients:
                clients.pop(client_id, None)
                if not clients:
                    self.presence.pop(channel_id, None)
            locks = self.object_locks.get(channel_id, {})
            for object_id, lock in list(locks.items()):
                if lock.get("clientId") == client_id:
                    locks.pop(object_id, None)
            if not locks:
                self.object_locks.pop(channel_id, None)
            self._prune_inactive_channels()
        self.broadcast(channel_id, "leave", {"projectId": public_id, "clientId": client_id})
        return self.snapshot(channel_id, public_id)

    def update_object_lock(self, channel_id, client_id, body, public_project_id=None):
        self.cleanup()
        public_id = self.public_project_id(channel_id, public_project_id or body.get("projectId"))
        object_id = str(body.get("objectId") or "").strip()
        locked = bool(body.get("locked"))
        if not object_id or not re.match(r"^[A-Za-z][\w-]*$", object_id):
            return self.snapshot(channel_id, public_id)
        now = self.now_fn()
        with self.lock:
            locks = self.object_locks.setdefault(channel_id, {})
            clients = self.presence.setdefault(channel_id, {})
            client = clients.get(client_id, {"clientId": client_id, "name": "Guest", "avatar": "", "color": "#0B7F7A"})
            current = locks.get(object_id)
            if locked:
                if current and current.get("clientId") != client_id and now - int(current.get("updatedAt") or 0) <= self.lock_ttl_ms:
                    return {"projectId": public_id, "ok": False, "lock": current, **self.snapshot(channel_id, public_id)}
                lock = {
                    "projectId": public_id,
                    "objectId": object_id,
                    "clientId": client_id,
                    "name": client.get("name") or "Guest",
                    "avatar": client.get("avatar") or "",
                    "color": client.get("color") or "#0B7F7A",
                    "updatedAt": now,
                }
                locks[object_id] = lock
                client["editing"] = object_id
                clients[client_id] = {**client, "lastSeen": now}
            else:
                lock = locks.get(object_id)
                if lock and lock.get("clientId") == client_id:
                    locks.pop(object_id, None)
                if clients.get(client_id, {}).get("editing") == object_id:
                    clients[client_id]["editing"] = None
                    clients[client_id]["lastSeen"] = now
            if not locks:
                self.object_locks.pop(channel_id, None)
        snapshot = self.snapshot(channel_id, public_id)
        self.broadcast(channel_id, "locks", snapshot, exclude=client_id)
        return {"ok": True, **snapshot}
