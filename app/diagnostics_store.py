import json
import math
import re
import time
from pathlib import Path


CLIENT_ERROR_MAX_LINES = 1000
TOOL_USAGE_MAX_LINES = 3000


def now_ms():
    return int(time.time() * 1000)


def bounded_log_line_limit(value):
    try:
        return max(1, int(value))
    except (TypeError, ValueError):
        return 1


def compact_log_value(value, limit):
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    return text[: limit - 3].rstrip() + "..." if len(text) > limit else text


def clean_log_id(value, limit=96):
    return re.sub(r"[^A-Za-z0-9_.:-]+", "-", str(value or "").strip())[:limit]


def clean_log_enum(value, limit=80):
    text = re.sub(r"[^A-Za-z0-9_.:-]+", "-", str(value or "").strip())
    text = re.sub(r"-+", "-", text).strip("-")
    return text[:limit]


def clean_log_number(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    return round(number, 3)


def normalize_tool_metrics(metrics):
    if not isinstance(metrics, dict):
        return {}
    clean = {}
    for key, value in metrics.items():
        safe_key = clean_log_enum(key, 48)
        if not safe_key:
            continue
        if re.search(r"text|content|latex|formula|markdown|html|url|href|title|label|message|stack|source|body|raw|value|name", safe_key, re.I):
            continue
        number = clean_log_number(value)
        if number is not None:
            clean[safe_key] = number
        elif isinstance(value, bool):
            clean[safe_key] = bool(value)
        elif isinstance(value, str) and len(value) <= 80:
            enum = clean_log_enum(value, 80)
            if enum:
                clean[safe_key] = enum
    return clean


def normalize_tool_usage(body, now_fn=None):
    body = body if isinstance(body, dict) else {}
    now = (now_fn or now_ms)()
    viewport = body.get("viewport") if isinstance(body.get("viewport"), dict) else {}
    return {
        "id": clean_log_id(body.get("id")) or f"tool-{now}",
        "receivedAt": now,
        "occurredAt": int(body.get("occurredAt") or now) if str(body.get("occurredAt") or "").isdigit() else now,
        "tool": clean_log_enum(body.get("tool"), 80),
        "action": clean_log_enum(body.get("action"), 80),
        "status": clean_log_enum(body.get("status") or "ok", 40),
        "projectId": clean_log_id(body.get("projectId"), 80),
        "clientId": clean_log_id(body.get("clientId"), 96),
        "activeTool": clean_log_enum(body.get("activeTool"), 80),
        "build": clean_log_enum(body.get("build"), 100),
        "operationType": clean_log_enum(body.get("operationType"), 80),
        "objectId": clean_log_id(body.get("objectId"), 96),
        "targetId": clean_log_id(body.get("targetId"), 96),
        "objectKind": clean_log_enum(body.get("objectKind"), 60),
        "targetKind": clean_log_enum(body.get("targetKind"), 60),
        "mode": clean_log_enum(body.get("mode"), 60),
        "surface": clean_log_enum(body.get("surface"), 60),
        "placement": clean_log_enum(body.get("placement"), 60),
        "metrics": normalize_tool_metrics(body.get("metrics")),
        "viewport": {
            "width": clean_log_number(viewport.get("width")) or 0,
            "height": clean_log_number(viewport.get("height")) or 0,
            "scale": clean_log_number(viewport.get("scale")) or 1,
        },
    }


def _field_limit(limit, max_field):
    return min(int(limit), int(max_field)) if max_field else int(limit)


def normalize_client_error(body, now_fn=None, max_field=None):
    body = body if isinstance(body, dict) else {}
    now = (now_fn or now_ms)()
    viewport = body.get("viewport") if isinstance(body.get("viewport"), dict) else {}
    return {
        "id": clean_log_id(body.get("id")) or f"err-{now}",
        "receivedAt": now,
        "occurredAt": int(body.get("occurredAt") or now) if str(body.get("occurredAt") or "").isdigit() else now,
        "level": compact_log_value(body.get("level") or "error", _field_limit(24, max_field)),
        "kind": compact_log_value(body.get("kind") or "runtime", _field_limit(40, max_field)),
        "message": compact_log_value(body.get("message"), _field_limit(600, max_field)),
        "stack": compact_log_value(body.get("stack"), _field_limit(1400, max_field)),
        "source": compact_log_value(body.get("source"), _field_limit(260, max_field)),
        "line": int(body.get("line") or 0) if str(body.get("line") or "").isdigit() else 0,
        "column": int(body.get("column") or 0) if str(body.get("column") or "").isdigit() else 0,
        "projectId": clean_log_id(body.get("projectId"), 80),
        "clientId": clean_log_id(body.get("clientId"), 96),
        "clientName": compact_log_value(body.get("clientName"), _field_limit(60, max_field)),
        "selectedId": clean_log_id(body.get("selectedId"), 96),
        "selectedIds": [clean_log_id(item, 96) for item in body.get("selectedIds", [])[:20]] if isinstance(body.get("selectedIds"), list) else [],
        "activeTool": compact_log_value(body.get("activeTool"), _field_limit(40, max_field)),
        "path": compact_log_value(body.get("path"), _field_limit(240, max_field)),
        "build": compact_log_value(body.get("build"), _field_limit(80, max_field)),
        "userAgent": compact_log_value(body.get("userAgent"), _field_limit(220, max_field)),
        "viewport": {
            "width": int(viewport.get("width") or 0) if str(viewport.get("width") or "").isdigit() else 0,
            "height": int(viewport.get("height") or 0) if str(viewport.get("height") or "").isdigit() else 0,
            "scale": compact_log_value(viewport.get("scale"), _field_limit(24, max_field)),
        },
    }


def append_tool_usage(path, body, *, max_lines=TOOL_USAGE_MAX_LINES, now_fn=None):
    target_path = Path(path)
    target_path.parent.mkdir(parents=True, exist_ok=True)
    entry = normalize_tool_usage(body, now_fn=now_fn)
    with target_path.open("a", encoding="utf-8") as target:
        target.write(json.dumps(entry, ensure_ascii=False, separators=(",", ":")) + "\n")
    trim_jsonl_log(target_path, max_lines=max_lines)
    return entry


def append_client_error(path, body, *, max_lines=CLIENT_ERROR_MAX_LINES, max_field=None, now_fn=None):
    target_path = Path(path)
    target_path.parent.mkdir(parents=True, exist_ok=True)
    entry = normalize_client_error(body, now_fn=now_fn, max_field=max_field)
    with target_path.open("a", encoding="utf-8") as target:
        target.write(json.dumps(entry, ensure_ascii=False, separators=(",", ":")) + "\n")
    trim_jsonl_log(target_path, max_lines=max_lines)
    return entry


def trim_jsonl_log(path, *, max_lines):
    target_path = Path(path)
    if not target_path.exists():
        return
    max_lines = bounded_log_line_limit(max_lines)
    lines = target_path.read_text(encoding="utf-8", errors="replace").splitlines()
    if len(lines) <= max_lines:
        return
    target_path.write_text("\n".join(lines[-max_lines:]) + "\n", encoding="utf-8")


def query_value(query, key, fallback=""):
    values = query.get(key) if isinstance(query, dict) else None
    if isinstance(values, list) and values:
        return values[0]
    return fallback


def query_limit(query, key, fallback, maximum):
    try:
        return max(1, min(maximum, int(query_value(query, key, fallback))))
    except (TypeError, ValueError):
        return fallback


def recent_tool_usage(path, query, *, max_lines=TOOL_USAGE_MAX_LINES):
    target_path = Path(path)
    if not target_path.exists():
        return []
    project_id = clean_log_id(query_value(query, "projectId"), 80)
    client_id = clean_log_id(query_value(query, "clientId"), 96)
    limit = query_limit(query, "limit", 120, 500)
    entries = []
    for entry in read_jsonl_entries(target_path, max_lines=max_lines):
        if project_id and entry.get("projectId") != project_id:
            continue
        if client_id and entry.get("clientId") != client_id:
            continue
        entries.append(entry)
    return entries[-limit:]


def recent_client_errors(path, query, *, max_lines=CLIENT_ERROR_MAX_LINES):
    target_path = Path(path)
    if not target_path.exists():
        return []
    project_id = clean_log_id(query_value(query, "projectId"), 80)
    client_id = clean_log_id(query_value(query, "clientId"), 96)
    limit = query_limit(query, "limit", 80, 200)
    entries = []
    for entry in read_jsonl_entries(target_path, max_lines=max_lines):
        if project_id and entry.get("projectId") != project_id:
            continue
        if client_id and entry.get("clientId") != client_id:
            continue
        entries.append(entry)
    return entries[-limit:]


def read_jsonl_entries(path, max_lines=3000):
    target_path = Path(path)
    if not target_path.exists():
        return []
    max_lines = bounded_log_line_limit(max_lines)
    entries = []
    for line in target_path.read_text(encoding="utf-8", errors="replace").splitlines()[-max_lines:]:
        try:
            entry = json.loads(line)
        except json.JSONDecodeError:
            continue
        entries.append(entry)
    return entries


def entries_since(entries, window_ms, now_fn=None):
    cutoff = (now_fn or now_ms)() - int(window_ms)
    return [
        entry
        for entry in entries
        if int(entry.get("occurredAt") or entry.get("receivedAt") or entry.get("timestamp") or 0) >= cutoff
    ]
