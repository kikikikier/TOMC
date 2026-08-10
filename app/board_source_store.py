import os
import time

import tomc_file_format


class BoardSourceStore:
    def __init__(self, workspace_paths, event_recorder=None, time_fn=None):
        self.workspace_paths = workspace_paths
        self.event_recorder = event_recorder
        self.time_fn = time_fn or time.perf_counter

    def path_for(self, project_id, workspace_id=None):
        project_id = str(project_id or "").strip()
        if not project_id:
            return None
        return self.workspace_paths.project_path(project_id, workspace_id)

    def write_path_for(self, project_id, workspace_id=None):
        project_id = str(project_id or "").strip()
        if not project_id:
            return None
        if hasattr(self.workspace_paths, "project_write_path"):
            return self.workspace_paths.project_write_path(project_id, workspace_id)
        return self.path_for(project_id, workspace_id)

    def exists(self, project_id, workspace_id=None):
        path = self.path_for(project_id, workspace_id)
        if not path:
            return False
        try:
            return path.exists()
        except OSError:
            return False

    def read(self, project_id, workspace_id=None):
        started = self.time_fn()
        path = self.path_for(project_id, workspace_id)
        if not path:
            return None
        try:
            if not path.exists():
                self.record_source_io("read", project_id, workspace_id, path, False, started)
                return None
            source = path.read_text(encoding="utf-8")
            self.record_source_io("read", project_id, workspace_id, path, True, started, source)
            return source
        except OSError:
            self.record_source_io("read", project_id, workspace_id, path, False, started)
            return None

    def write(self, project_id, workspace_id, source):
        started = self.time_fn()
        path = self.write_path_for(project_id, workspace_id)
        if not path:
            return False
        formatted_source = self.source_for_path(path, source)
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            written = self.write_text_atomically(path, formatted_source)
            self.record_source_io("write", project_id, workspace_id, path, written, started, formatted_source)
            return written
        except OSError:
            self.record_source_io("write", project_id, workspace_id, path, False, started, formatted_source)
            return False

    def copy(self, source_project_id, target_project_id, workspace_id=None):
        source = self.read(source_project_id, workspace_id)
        if source is None:
            return None
        if not self.write(target_project_id, workspace_id, source):
            return None
        return self.read(target_project_id, workspace_id) or source

    def delete(self, project_id, workspace_id=None):
        started = self.time_fn()
        path = self.path_for(project_id, workspace_id)
        if not path:
            return False
        try:
            if not path.exists():
                self.record_source_io("delete", project_id, workspace_id, path, False, started)
                return False
            path.unlink()
            self.record_source_io("delete", project_id, workspace_id, path, True, started)
            return True
        except OSError:
            self.record_source_io("delete", project_id, workspace_id, path, False, started)
            return False

    def source_for_path(self, path, source):
        if tomc_file_format.is_tomc_path(path):
            return tomc_file_format.ensure_tomc_document(source)
        return str(source)

    def write_text_atomically(self, path, text):
        temp_path = self.temp_path_for(path)
        try:
            temp_path.write_text(text, encoding="utf-8")
            temp_path.replace(path)
            return True
        except OSError:
            try:
                temp_path.unlink()
            except OSError:
                pass
            return False

    def temp_path_for(self, path):
        raw_name = getattr(path, "name", "") or str(path or "board.tomc")
        target_name = str(raw_name).replace("\\", "/").rsplit("/", 1)[-1] or "board.tomc"
        temp_name = f".{target_name}.{os.getpid()}.{time.time_ns()}.tmp"
        return path.with_name(temp_name)

    def record_source_io(self, operation, project_id, workspace_id, path, success, started, source=None):
        if not self.event_recorder:
            return
        try:
            format_status = tomc_file_format.validate_tomc_document(source) if source is not None else None
            fields = {
                "operation": operation,
                "projectId": str(project_id or ""),
                "workspaceId": str(workspace_id or ""),
                "fileType": self.file_type_for_path(path),
                "success": bool(success),
                "bytes": self.source_size_bytes(source) if source is not None and success else 0,
                "durationMs": round((self.time_fn() - started) * 1000, 3),
            }
            if format_status is not None:
                fields.update({
                    "formatValid": bool(format_status["ok"]),
                    "formatErrorCount": int(format_status["errorCount"]),
                    "formatWarningCount": int(format_status["warningCount"]),
                    "formatVersion": format_status["version"],
                })
            self.event_recorder(
                "board_source_io",
                **fields,
            )
        except Exception:
            pass

    def file_type_for_path(self, path):
        if tomc_file_format.is_tomc_path(path):
            return "tomc"
        return "unknown"

    @staticmethod
    def source_size_bytes(source):
        return len(str(source or "").encode("utf-8"))
