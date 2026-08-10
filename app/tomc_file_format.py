import re


TOMC_EXTENSION = ".tomc"
DEFAULT_TOMC_VERSION = "0.1"
DEFAULT_TITLE = "Untitled board"
TOMC_KIND = "board"
SOURCE_ENCODING = "utf-8"
TOMC_CONTENT_TYPE = "text/vnd.tomc; charset=utf-8"
SUPPORTED_TOMC_VERSIONS = {DEFAULT_TOMC_VERSION}

FRONTMATTER_RE = re.compile(r"^---\n([\s\S]*?)\n---\n?")
CONTROL_CHARACTER_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


def is_tomc_path(path):
    return str(path or "").lower().endswith(TOMC_EXTENSION)


def is_supported_source_path(path):
    return is_tomc_path(path)


def project_file_name(project_id, extension=TOMC_EXTENSION):
    return f"{project_id}{extension}"


def frontmatter_fields(source):
    match = FRONTMATTER_RE.match(normalize_text(source))
    if not match:
        return {}
    fields = {}
    for line in match.group(1).split("\n"):
        field = re.match(r"^([A-Za-z0-9_-]+):\s*(.*)$", line)
        if field:
            fields[field.group(1)] = field.group(2).strip()
    return fields


def document_parts(source):
    text = normalize_text(source)
    match = FRONTMATTER_RE.match(text)
    fields = frontmatter_fields(text)
    body = text[match.end():] if match else text
    if match and body.startswith("\n"):
        body = body[1:]
    return {
        "manifest": fields,
        "body": body,
        "tomc": fields.get("tomc", ""),
        "kind": unquote_manifest_value(fields.get("kind") or ""),
        "title": document_title(text),
    }


def document_title(source, fallback=DEFAULT_TITLE):
    title = unquote_manifest_value(frontmatter_fields(source).get("title") or "")
    return title or fallback


def is_tomc_document(source):
    return bool(frontmatter_fields(source).get("tomc"))


def validate_tomc_document(source):
    text = normalize_text(source)
    fields = frontmatter_fields(text)
    errors = []
    warnings = []

    if CONTROL_CHARACTER_RE.search(text):
        errors.append(format_issue("binary-content", "TOMC source must stay UTF-8 plain text without binary control characters."))

    version = fields.get("tomc", "").strip()
    if not version:
        errors.append(format_issue("missing-tomc-manifest", "TOMC source must include a tomc manifest field."))
        return validation_result(False, version, "", errors, warnings)
    if version not in SUPPORTED_TOMC_VERSIONS:
        errors.append(format_issue("unsupported-tomc-version", f"TOMC version {version} is not supported by this build."))

    kind = unquote_manifest_value(fields.get("kind") or "")
    if kind != TOMC_KIND:
        errors.append(format_issue("unsupported-tomc-kind", "TOMC source must declare kind: board."))

    title = unquote_manifest_value(fields.get("title") or "")
    if not title:
        errors.append(format_issue("missing-title", "TOMC source must include a readable title."))

    encoding = unquote_manifest_value(fields.get("sourceEncoding") or "")
    if encoding and encoding.lower() != SOURCE_ENCODING:
        errors.append(format_issue("unsupported-source-encoding", "TOMC sourceEncoding must be utf-8."))
    elif not encoding:
        warnings.append(format_issue("missing-source-encoding", "TOMC source should declare sourceEncoding: utf-8.", severity="warning"))

    return validation_result(not errors, version, kind, errors, warnings)


def ensure_tomc_document(source, title=None):
    text = normalize_text(source)
    existing_fields = frontmatter_fields(text)
    required = required_manifest_fields(existing_fields, title)
    match = FRONTMATTER_RE.match(text)
    if match and is_tomc_document(text) and has_required_manifest_fields(existing_fields):
        return text
    if not match:
        return "---\n" + "\n".join(f"{key}: {value}" for key, value in required) + "\n---\n\n" + text

    next_frontmatter = "---\n" + "\n".join(repaired_manifest_lines(match.group(1), required)) + "\n---\n"
    return next_frontmatter + text[match.end():]


def normalize_text(source):
    return str(source or "").replace("\r\n", "\n").replace("\r", "\n")


def required_manifest_fields(existing_fields=None, title=None):
    fields = existing_fields or {}
    return [
        ("tomc", fields.get("tomc") or DEFAULT_TOMC_VERSION),
        ("kind", fields.get("kind") or TOMC_KIND),
        ("title", fields.get("title") or quote_manifest_value(title or DEFAULT_TITLE)),
        ("createdWith", fields.get("createdWith") or "TOMC"),
        ("sourceEncoding", fields.get("sourceEncoding") or SOURCE_ENCODING),
    ]


def has_required_manifest_fields(fields):
    return all(key in fields for key, _value in required_manifest_fields(fields))


def repaired_manifest_lines(existing_body, required):
    required_keys = {key for key, _value in required}
    preserved = []
    for line in existing_body.split("\n"):
        field = re.match(r"^([A-Za-z0-9_-]+):\s*(.*)$", line)
        if not field or field.group(1) not in required_keys:
            preserved.append(line)
    return [f"{key}: {value}" for key, value in required] + preserved


def format_issue(code, message, severity="error"):
    return {
        "code": code,
        "message": message,
        "severity": severity,
    }


def validation_result(ok, version, kind, errors, warnings):
    return {
        "ok": bool(ok),
        "version": version or "",
        "kind": kind or "",
        "errors": errors,
        "warnings": warnings,
        "errorCount": len(errors),
        "warningCount": len(warnings),
    }


def quote_manifest_value(value):
    clean = str(value or DEFAULT_TITLE).strip() or DEFAULT_TITLE
    return '"' + clean.replace("\\", "\\\\").replace('"', '\\"') + '"'


def unquote_manifest_value(value):
    text = str(value or "").strip()
    if len(text) < 2 or text[0] != '"' or text[-1] != '"':
        return text
    body = text[1:-1]
    result = []
    escaped = False
    for char in body:
        if escaped:
            result.append(char if char in {'"', "\\"} else char)
            escaped = False
        elif char == "\\":
            escaped = True
        else:
            result.append(char)
    if escaped:
        result.append("\\")
    return "".join(result)


def sidecar_dir_name(path):
    name = str(path or "").replace("\\", "/").rstrip("/").rsplit("/", 1)[-1]
    lower = name.lower()
    if lower.endswith(TOMC_EXTENSION):
        stem = name[:-len(TOMC_EXTENSION)]
    else:
        stem = name.rsplit(".", 1)[0] if "." in name else name
    return f"{stem or 'board'}.tomc-assets"


def content_type_for_path(path):
    if is_tomc_path(path):
        return TOMC_CONTENT_TYPE
    return ""


def display_name_for_path(path, fallback="Imported board"):
    name = str(path or "").replace("\\", "/").rstrip("/").rsplit("/", 1)[-1]
    lower = name.lower()
    if lower.endswith(TOMC_EXTENSION):
        name = name[:-len(TOMC_EXTENSION)]
    clean = name.strip()
    return clean or fallback
