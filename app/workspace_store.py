from pathlib import Path
import hashlib
import re
import time

import tomc_file_format


WORKSPACE_ID_MAX_LENGTH = 96
WORKSPACE_ID_HASH_LENGTH = 10


def safe_workspace_id(value):
    raw = str(value or "").strip()
    if not raw:
        return "default"
    clean = re.sub(r"[^a-zA-Z0-9_-]+", "-", raw)
    clean = re.sub(r"-+", "-", clean).strip("-")
    if not clean:
        return "default"
    if clean == raw and len(clean) <= WORKSPACE_ID_MAX_LENGTH:
        return clean
    digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:WORKSPACE_ID_HASH_LENGTH]
    suffix = f"-{digest}"
    stem_length = WORKSPACE_ID_MAX_LENGTH - len(suffix)
    return f"{clean[:stem_length].rstrip('-_') or 'workspace'}{suffix}"


def sanitize_asset_name(name, now_fn=None):
    clean = re.sub(r"[^\w.\-]+", "-", str(name or "").strip())
    clean = re.sub(r"-+", "-", clean).strip("-.")
    if not clean:
        now_fn = now_fn or (lambda: int(time.time() * 1000))
        clean = f"media-{int(now_fn())}"
    stem, dot, suffix = clean.rpartition(".")
    if not dot:
        return clean[:80]
    return f"{stem[:72] or 'media'}.{suffix[:12]}"


class WorkspacePaths:
    def __init__(self, projects_dir, index_path, asset_upload_dir, workspaces_dir=None):
        self.projects_dir = Path(projects_dir)
        self.index_path = Path(index_path)
        self.asset_upload_dir = Path(asset_upload_dir)
        self.workspaces_dir = Path(workspaces_dir) if workspaces_dir else self.projects_dir / "workspaces"

    def workspace_projects_dir(self, workspace_id=None):
        if not workspace_id:
            return self.projects_dir
        return self.workspaces_dir / safe_workspace_id(workspace_id)

    def workspace_index_path(self, workspace_id=None):
        if not workspace_id:
            return self.index_path
        return self.workspace_projects_dir(workspace_id) / "projects.json"

    def workspace_asset_upload_dir(self, workspace_id=None):
        if not workspace_id:
            return self.asset_upload_dir
        return self.asset_upload_dir / "workspaces" / safe_workspace_id(workspace_id)

    def project_path(self, project_id, workspace_id=None):
        candidates = self.project_candidate_paths(project_id, workspace_id)
        if not candidates:
            return None
        for path in candidates:
            try:
                if path.exists():
                    return path
            except OSError:
                continue
        return candidates[0]

    def project_write_path(self, project_id, workspace_id=None):
        candidates = self.project_candidate_paths(project_id, workspace_id)
        if not candidates:
            return None
        return candidates[0]

    def project_candidate_paths(self, project_id, workspace_id=None):
        if not re.match(r"^[a-zA-Z0-9_-]+$", str(project_id or "")):
            return []
        projects_dir = self.workspace_projects_dir(workspace_id).resolve()
        candidates = [
            (projects_dir / tomc_file_format.project_file_name(project_id, tomc_file_format.TOMC_EXTENSION)).resolve(),
        ]
        return [path for path in candidates if projects_dir in path.parents]

    def unique_asset_path(self, name, workspace_id=None, now_fn=None):
        safe_name = sanitize_asset_name(name, now_fn=now_fn)
        asset_dir = self.workspace_asset_upload_dir(workspace_id).resolve()
        path = (asset_dir / safe_name).resolve()
        if asset_dir not in path.parents:
            now_fn = now_fn or (lambda: int(time.time() * 1000))
            safe_name = f"media-{int(now_fn())}"
            path = (asset_dir / safe_name).resolve()
        if not path.exists():
            return safe_name, path
        stem, dot, suffix = safe_name.rpartition(".")
        stem = stem if dot else safe_name
        extension = f".{suffix}" if dot else ""
        for index in range(2, 10000):
            candidate = f"{stem}-{index}{extension}"
            path = (asset_dir / candidate).resolve()
            if not path.exists():
                return candidate, path
        now_fn = now_fn or (lambda: int(time.time() * 1000))
        candidate = f"{stem}-{int(now_fn())}{extension}"
        return candidate, (asset_dir / candidate).resolve()

    def asset_src_for_workspace(self, safe_name, workspace_id=None):
        if not workspace_id:
            return f"./assets/uploads/{safe_name}"
        return f"./assets/uploads/workspaces/{safe_workspace_id(workspace_id)}/{safe_name}"

    def workspace_index_entries(self):
        entries = []
        if self.index_path.exists():
            entries.append((None, self.index_path))
        if self.workspaces_dir.exists():
            for path in sorted(self.workspaces_dir.glob("*/projects.json")):
                entries.append((path.parent.name, path))
        return entries
