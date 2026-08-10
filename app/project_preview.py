import re


EMPTY_PREVIEW = {"total": 0, "counts": {}, "items": []}
BLOCK_HEADER_PATTERN = re.compile(r"^:::(\w+)([^\n]*)", re.MULTILINE)
AT_PATTERN = re.compile(r"\bat\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\)")
SIZE_PATTERN = re.compile(r"\bsize\((\d+(?:\.\d+)?),(\d+(?:\.\d+)?|auto)\)")


def empty_preview():
    return {"total": 0, "counts": {}, "items": []}


def normalize_preview_items(items):
    if not items:
        return []
    min_x = min(item["x"] for item in items)
    min_y = min(item["y"] for item in items)
    max_x = max(item["x"] + item["width"] for item in items)
    max_y = max(item["y"] + item["height"] for item in items)
    width = max(1, max_x - min_x)
    height = max(1, max_y - min_y)
    return [
        {
            "type": item["type"],
            "x": round((item["x"] - min_x) / width, 4),
            "y": round((item["y"] - min_y) / height, 4),
            "width": round(item["width"] / width, 4),
            "height": round(item["height"] / height, 4),
        }
        for item in items
    ]


def preview_from_source(source, item_limit=10):
    blocks = []
    counts = {}
    for match in BLOCK_HEADER_PATTERN.finditer(str(source or "")):
        block_type = match.group(1)
        if block_type == "origin":
            continue
        header = match.group(2) or ""
        counts[block_type] = counts.get(block_type, 0) + 1
        if block_type == "arrow" or len(blocks) >= item_limit:
            continue
        at_match = AT_PATTERN.search(header)
        size_match = SIZE_PATTERN.search(header)
        if not at_match:
            continue
        width = float(size_match.group(1)) if size_match else 120
        raw_height = size_match.group(2) if size_match else "80"
        height = float(raw_height) if raw_height != "auto" else 100
        blocks.append({
            "type": block_type,
            "x": float(at_match.group(1)),
            "y": float(at_match.group(2)),
            "width": max(8, width),
            "height": max(8, height),
        })
    return {
        "total": sum(counts.values()),
        "counts": counts,
        "items": normalize_preview_items(blocks),
    }


class ProjectPreviewStore:
    def __init__(self, workspace_paths, item_limit=10, max_entries=512):
        self.workspace_paths = workspace_paths
        self.item_limit = item_limit
        self.max_entries = max(1, int(max_entries or 1))
        self._cache = {}

    def clear(self):
        self._cache = {}

    def _evict_over_capacity(self):
        while len(self._cache) > self.max_entries:
            oldest_key = next(iter(self._cache))
            self._cache.pop(oldest_key, None)

    def preview(self, project_id, workspace_id=None):
        path = self.workspace_paths.project_path(project_id, workspace_id)
        if not path or not path.exists():
            return empty_preview()
        try:
            stat = path.stat()
            stamp = (str(path), getattr(stat, "st_mtime_ns", None), getattr(stat, "st_size", None))
        except OSError:
            return empty_preview()
        cached = self._cache.get(stamp)
        if cached is not None:
            return cached
        try:
            source = path.read_text(encoding="utf-8")
        except OSError:
            return empty_preview()
        preview = preview_from_source(source, item_limit=self.item_limit)
        self._cache = {
            key: value
            for key, value in self._cache.items()
            if key[0] != stamp[0]
        }
        self._cache[stamp] = preview
        self._evict_over_capacity()
        return preview
