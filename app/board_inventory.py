import json
from collections import OrderedDict
import re

import tomc_file_format


DEFAULT_MAX_CACHE_ENTRIES = 512
FORMULA_SIGNAL_RE = re.compile(r"\bformula(?:_|\b)|formula_recalculate", re.I)


class BoardInventoryStore:
    def __init__(self, max_entries=DEFAULT_MAX_CACHE_ENTRIES):
        self.max_entries = max(1, int(max_entries or DEFAULT_MAX_CACHE_ENTRIES))
        self._source_fact_cache = OrderedDict()

    def collect(self, workspace_paths, preview_fn=None, default_workspace_id="default"):
        return collect_board_inventory(
            workspace_paths,
            preview_fn=preview_fn,
            default_workspace_id=default_workspace_id,
            source_facts_fn=self.source_facts,
        )

    def source_facts(self, path, project_id, workspace_id):
        stat = stat_facts(path)
        if not stat["available"]:
            return read_source_facts(path)
        key = (str(workspace_id or ""), str(project_id or ""), str(path), stat["size"], stat["mtimeNs"])
        cached = self._source_fact_cache.get(key)
        if cached is not None:
            self._source_fact_cache.move_to_end(key)
            return dict(cached)
        facts = read_source_facts(path, stat)
        self._source_fact_cache[key] = dict(facts)
        while len(self._source_fact_cache) > self.max_entries:
            self._source_fact_cache.popitem(last=False)
        return dict(facts)

    def clear(self):
        self._source_fact_cache.clear()

    def cache_size(self):
        return len(self._source_fact_cache)


def collect_board_inventory(workspace_paths, preview_fn=None, default_workspace_id="default", source_facts_fn=None):
    boards = []
    for workspace_id, index_path in workspace_paths.workspace_index_entries():
        try:
            index = json.loads(index_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        projects = index.get("projects", [])
        if not isinstance(projects, list):
            continue
        for project in projects:
            if not isinstance(project, dict):
                continue
            project_id = str(project.get("id") or "").strip()
            if not project_id:
                continue
            path = workspace_paths.project_path(project_id, workspace_id)
            if not path or not path.exists():
                continue
            facts = source_facts_fn(path, project_id, workspace_id) if source_facts_fn else read_source_facts(path)
            boards.append({
                "boardId": project_id,
                "workspaceId": workspace_id or default_workspace_id,
                "name": project.get("name") or project_id,
                "size": facts["size"],
                "fileType": file_type_for_path(path),
                "sourceAvailable": facts["sourceAvailable"],
                "formatValid": facts["formatValid"],
                "formatErrorCount": facts["formatErrorCount"],
                "formatWarningCount": facts["formatWarningCount"],
                "formatVersion": facts["formatVersion"],
                "formulaSignalCount": facts["formulaSignalCount"],
                "preview": preview_fn(project_id, workspace_id) if preview_fn else {"total": 0, "counts": {}, "items": []},
            })
    return boards


def read_source_facts(path, stat=None, *_unused):
    source_available = True
    source = ""
    size = int((stat or {}).get("size") or 0)
    try:
        source = path.read_text(encoding="utf-8")
        if not size:
            size = len(source.encode("utf-8"))
    except OSError:
        source_available = False
        source = ""
        size = 0
    validation = tomc_file_format.validate_tomc_document(source) if source_available else {
        "ok": False,
        "version": "",
        "errorCount": 0,
        "warningCount": 0,
    }
    return {
        "size": size,
        "sourceAvailable": source_available,
        "formatValid": bool(validation["ok"]),
        "formatErrorCount": int(validation["errorCount"]),
        "formatWarningCount": int(validation["warningCount"]),
        "formatVersion": validation["version"],
        "formulaSignalCount": count_formula_signals(source) if source_available else 0,
    }


def stat_facts(path):
    try:
        stat = path.stat()
    except OSError:
        return {"available": False, "size": 0, "mtimeNs": None}
    mtime_ns = getattr(stat, "st_mtime_ns", None)
    if mtime_ns is None:
        mtime = getattr(stat, "st_mtime", None)
        mtime_ns = int(float(mtime) * 1000000000) if mtime is not None else None
    return {
        "available": True,
        "size": int(getattr(stat, "st_size", 0) or 0),
        "mtimeNs": mtime_ns,
    }


def count_formula_signals(source):
    return len(FORMULA_SIGNAL_RE.findall(source or ""))


def file_type_for_path(path):
    if tomc_file_format.is_tomc_path(path):
        return "tomc"
    return "unknown"
