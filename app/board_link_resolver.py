import json
import re


VALID_BOARD_LINK_TOKEN = re.compile(r"^[A-Za-z0-9_-]{8,80}$")


def project_link_tokens(project):
    tokens = []
    share_id = str(project.get("shareId") or "").strip()
    if share_id:
        tokens.append(share_id)
    access = project.get("access") if isinstance(project.get("access"), dict) else {}
    for value in access.values():
        token = str(value or "").strip()
        if token:
            tokens.append(token)
    return tokens


class BoardLinkResolver:
    def __init__(self, workspace_paths, access_adapter, index_loader=None, source_store=None, refresh_on_index_change=True):
        self.workspace_paths = workspace_paths
        self.access_adapter = access_adapter
        self.index_loader = index_loader or self.read_index
        self.source_store = source_store
        self.refresh_on_index_change = bool(refresh_on_index_change)
        self._stamp = None
        self._links_by_token = {}

    @staticmethod
    def read_index(path):
        return json.loads(path.read_text(encoding="utf-8"))

    def clear(self):
        self._stamp = None
        self._links_by_token = {}

    def source_exists(self, project_id, workspace_id=None):
        if self.source_store:
            return self.source_store.exists(project_id, workspace_id)
        path = self.workspace_paths.project_path(project_id, workspace_id)
        try:
            return bool(path and path.exists())
        except OSError:
            return False

    def read_source(self, project_id, workspace_id=None):
        if self.source_store:
            return self.source_store.read(project_id, workspace_id)
        path = self.workspace_paths.project_path(project_id, workspace_id)
        try:
            if not path or not path.exists():
                return None
            return path.read_text(encoding="utf-8")
        except OSError:
            return None

    def index_stamp(self):
        entries = []
        for workspace_id, path in self.workspace_paths.workspace_index_entries():
            try:
                stat = path.stat()
            except OSError:
                continue
            entries.append((workspace_id, path, stat.st_mtime_ns, stat.st_size))
        return tuple(entries)

    def ensure_cache(self):
        if not self.refresh_on_index_change and self._stamp is not None:
            return
        stamp = self.index_stamp()
        if stamp == self._stamp:
            return
        links_by_token = {}
        for workspace_id, index_path, _mtime_ns, _size in stamp:
            try:
                index = self.index_loader(index_path)
            except (OSError, ValueError, json.JSONDecodeError):
                continue
            for project in index.get("projects", []):
                project_id = project.get("id")
                if not self.source_exists(project_id, workspace_id):
                    continue
                for token in project_link_tokens(project):
                    access_role = self.access_adapter.board_access_role(project, token)
                    if access_role and token not in links_by_token:
                        links_by_token[token] = {
                            "workspaceId": workspace_id,
                            "project": dict(project),
                            "path": self.workspace_paths.project_path(project_id, workspace_id),
                            "accessRole": access_role,
                        }
        self._stamp = stamp
        self._links_by_token = links_by_token

    def find_project_by_share_id(self, share_id, include_source=True):
        token = str(share_id or "").strip()
        if not VALID_BOARD_LINK_TOKEN.match(token):
            return None
        self.ensure_cache()
        found = self._links_by_token.get(token)
        if not found:
            return None
        project_id = found["project"].get("id")
        if not self.source_exists(project_id, found["workspaceId"]):
            return None
        source = self.read_source(project_id, found["workspaceId"]) if include_source else ""
        if include_source and source is None:
            return None
        return {
            "workspaceId": found["workspaceId"],
            "project": dict(found["project"]),
            "path": found["path"],
            "source": source,
            "accessRole": found["accessRole"],
        }
