import base64
import mimetypes

import workspace_store


class AssetUploadStore:
    def __init__(self, workspace_paths, now_fn, max_bytes=None):
        self.workspace_paths = workspace_paths
        self.now_fn = now_fn
        self.max_bytes = self.normalize_max_bytes(max_bytes)

    @staticmethod
    def response(status, payload=None):
        return {"status": status, "payload": payload}

    @staticmethod
    def normalize_max_bytes(value):
        if value is None:
            return 75 * 1024 * 1024
        try:
            number = int(value)
        except (TypeError, ValueError):
            return 75 * 1024 * 1024
        return number if number > 0 else 75 * 1024 * 1024

    def decode_payload(self, raw_data):
        if isinstance(raw_data, (bytes, bytearray)):
            payload = bytes(raw_data)
            return payload or None
        if not isinstance(raw_data, str) or not raw_data:
            return None
        if "," in raw_data and raw_data.split(",", 1)[0].startswith("data:"):
            raw_data = raw_data.split(",", 1)[1]
        try:
            payload = base64.b64decode(raw_data, validate=True)
        except Exception:
            return None
        return payload or None

    def upload(self, workspace_id, body):
        payload = self.decode_payload(body.get("data") if isinstance(body, dict) else None)
        if not payload:
            return self.response(400)
        return self.store_payload(workspace_id, body, payload)

    def store_payload(self, workspace_id, body, payload):
        if len(payload) > self.max_bytes:
            return self.response(413, {
                "error": "asset_too_large",
                "maxBytes": self.max_bytes,
                "size": len(payload),
            })

        upload_dir = self.workspace_paths.workspace_asset_upload_dir(workspace_id)
        requested_name = body.get("name") if isinstance(body, dict) else ""
        fallback_name = f"media-{self.now_fn()}"
        name = workspace_store.sanitize_asset_name(requested_name or fallback_name, now_fn=self.now_fn)
        upload_dir.mkdir(parents=True, exist_ok=True)
        safe_name, path = self.workspace_paths.unique_asset_path(name, workspace_id, now_fn=self.now_fn)
        path.write_bytes(payload)
        content_type = str(body.get("type") or mimetypes.guess_type(safe_name)[0] or "").strip()
        return self.response(201, {
            "name": safe_name,
            "src": self.workspace_paths.asset_src_for_workspace(safe_name, workspace_id),
            "type": content_type,
            "size": len(payload),
        })
