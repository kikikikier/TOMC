import copy
import json


class WorkspaceIndexStore:
    def __init__(self, workspace_paths, max_entries=512):
        self.workspace_paths = workspace_paths
        self.max_entries = max(1, int(max_entries or 1))
        self._cache = {}

    def clear(self):
        self._cache = {}

    def clear_path(self, path):
        self._cache.pop(str(path), None)

    def _evict_over_capacity(self):
        while len(self._cache) > self.max_entries:
            oldest_key = next(iter(self._cache))
            self._cache.pop(oldest_key, None)

    def file_stamp(self, path):
        stat = path.stat()
        return (str(path), getattr(stat, "st_mtime_ns", None), getattr(stat, "st_size", None))

    def load(self, workspace_id=None):
        path = self.workspace_paths.workspace_index_path(workspace_id)
        stamp = self.file_stamp(path)
        cached = self._cache.get(str(path))
        if cached and cached[0] == stamp:
            return copy.deepcopy(cached[1])
        index = json.loads(path.read_text(encoding="utf-8"))
        self._cache[str(path)] = (stamp, copy.deepcopy(index))
        self._evict_over_capacity()
        return index

    def save(self, index, workspace_id=None):
        path = self.workspace_paths.workspace_index_path(workspace_id)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(index, ensure_ascii=False, indent=2), encoding="utf-8")
        self._cache[str(path)] = (self.file_stamp(path), copy.deepcopy(index))
        self._evict_over_capacity()
