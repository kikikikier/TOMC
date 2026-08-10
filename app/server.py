from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from queue import Empty
from urllib.parse import parse_qs, unquote, urlparse
import json
import math
import os
import re
import sys
import threading
import time

import admin_static_delivery
import api_error_response
import api_result_transport
import admin_auth_gateway
import asset_upload
import admin_resources
import admin_metrics
import admin_metrics_endpoints
import admin_diagnostics
import access_plane
import board_source_store
import board_link_resolver
import board_inventory
import admin_status_gateway
import diagnostics_gateway
import diagnostics_store
import host_resources
import json_request_body
import workspace_store
import workspace_index_store
import workspace_project_catalog
import workspace_project_read
import workspace_project_service
import workspace_bootstrap
import link_preview
import project_preview as project_preview_module
import private_workspace_access
import template_catalog
import static_asset_cache
import static_delivery
import realtime_server
import realtime_gateway
import realtime_context_resolver
import public_board_gateway
import request_telemetry
import runtime_observability
import session_cookie
import selfhost_admin_store
import static_response_telemetry
import tomc_file_format


ROOT = Path(__file__).resolve().parent
HOST_RESOURCE_PROBE = host_resources.HostResourceProbe(ROOT)
STATIC_ASSET_CACHE = static_asset_cache.StaticAssetCache()


def load_env_file(path):
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        text = line.strip()
        if not text or text.startswith("#") or "=" not in text:
            continue
        key, value = text.split("=", 1)
        key = key.strip().lstrip("\ufeff")
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


load_env_file(ROOT / ".env")


def env_path(name, fallback):
    value = os.environ.get(name)
    return Path(value) if value else Path(fallback)


def env_positive_int(name, fallback):
    try:
        value = int(os.environ.get(name, ""))
    except (TypeError, ValueError):
        return fallback
    return value if value > 0 else fallback


PROJECTS_DIR = env_path("TOMC_PROJECTS_DIR", ROOT / "projects")
INDEX_PATH = env_path("TOMC_PROJECTS_INDEX_PATH", PROJECTS_DIR / "projects.json")
WORKSPACES_DIR = env_path("TOMC_WORKSPACES_DIR", PROJECTS_DIR / "workspaces")
TEMPLATES_DIR = ROOT / "templates"
ASSET_UPLOAD_DIR = env_path("TOMC_ASSET_UPLOAD_DIR", ROOT / "assets" / "uploads")
ADMIN_STATIC_DIR = ROOT / "admin_static"
DIAGNOSTICS_DIR = ROOT / "diagnostics"
CLIENT_ERRORS_PATH = DIAGNOSTICS_DIR / "client-errors.jsonl"
TOOL_USAGE_PATH = DIAGNOSTICS_DIR / "tool-usage.jsonl"
DEFAULT_FOLDER_ID = "workspace"
TEMPLATE_FOLDER_ID = "templates"
HOST = os.environ.get("BOARD_HOST", "127.0.0.1")
PORT = int(os.environ.get("BOARD_PORT", "4173"))
REALTIME_TTL_MS = 30000
LOCK_TTL_MS = 120000
LINK_PREVIEW_CACHE = {}
LINK_PREVIEW_TTL_MS = 1000 * 60 * 30
LINK_PREVIEW_MAX_BYTES = 1024 * 1024
JSON_BODY_MAX_BYTES = json_request_body.max_body_bytes_from_env(os.environ.get("TOMC_MAX_JSON_BODY_BYTES"))
TOMC_MAX_ASSET_UPLOAD_BYTES = env_positive_int("TOMC_MAX_ASSET_UPLOAD_BYTES", 75 * 1024 * 1024)
ADMIN_COOKIE_NAME = "tomc_admin_session"
USER_COOKIE_NAME = "tomc_user_session"
ADMIN_STORE = selfhost_admin_store.SelfHostAdminStore(now_fn=lambda: now_ms())
ADMIN_STORE_LOCK = threading.Lock()
ADMIN_STORE_BOOTSTRAPPED = False
SERVER_STARTED_AT = time.time()
RESOURCE_SAMPLE_INTERVAL_MS = 10000
RESOURCE_HISTORY_MAX_SAMPLES = 260000
BOARD_INVENTORY_STORE = board_inventory.BoardInventoryStore()
RUNTIME_EVENT_MAX = 5000
SELFHOST_ACCOUNT_ID = os.environ.get("TOMC_SELFHOST_WORKSPACE_ID", "selfhost").strip() or "selfhost"


def selfhost_account():
    return {
        "id": SELFHOST_ACCOUNT_ID,
        "username": "owner",
        "displayName": "Owner",
        "access": "owner",
        "role": "owner",
    }


def make_workspace_paths():
    return workspace_store.WorkspacePaths(PROJECTS_DIR, INDEX_PATH, ASSET_UPLOAD_DIR, WORKSPACES_DIR)


WORKSPACE_PATHS = make_workspace_paths()


def legacy_uploaded_asset_path(clean_path):
    clean = str(clean_path or "").replace("\\", "/").lstrip("/")
    if not clean.startswith("assets/") or clean.startswith("assets/uploads/"):
        return None
    relative = clean.removeprefix("assets/")
    if not relative or "/" in relative or relative in {".", ".."}:
        return None
    upload_root = ASSET_UPLOAD_DIR.resolve()
    candidate = (upload_root / relative).resolve()
    if candidate != upload_root and upload_root in candidate.parents and candidate.is_file():
        return candidate
    requested = Path(relative)
    requested_stem = requested.stem
    requested_suffix = requested.suffix.lower()
    if len(requested_stem) < 12 or not requested_suffix:
        return None
    matches = []
    try:
        candidates = upload_root.rglob(f"*{requested_suffix}")
    except OSError:
        return None
    for candidate in candidates:
        try:
            resolved = candidate.resolve()
        except OSError:
            continue
        if resolved == upload_root or upload_root not in resolved.parents or not resolved.is_file():
            continue
        if resolved.suffix.lower() != requested_suffix:
            continue
        if requested_stem.startswith(resolved.stem):
            matches.append(resolved)
    if not matches:
        return None
    return sorted(matches, key=lambda item: (-len(item.stem), str(item)))[0]


def parse_content_type_params(value):
    parts = str(value or "").split(";")
    media_type = parts[0].strip().lower()
    params = {}
    for part in parts[1:]:
        if "=" not in part:
            continue
        key, raw_value = part.split("=", 1)
        params[key.strip().lower()] = raw_value.strip().strip('"')
    return media_type, params


def parse_content_disposition(value):
    disposition, params = parse_content_type_params(value)
    return disposition, params


def parse_multipart_form(raw, boundary):
    if not raw or not boundary:
        return {}, {}
    delimiter = b"--" + boundary
    fields = {}
    files = {}
    for part in raw.split(delimiter):
        if not part:
            continue
        if part.startswith(b"--"):
            break
        part = part.lstrip(b"\r\n")
        if not part:
            continue
        if part.endswith(b"\r\n"):
            part = part[:-2]
        header_blob, separator, body = part.partition(b"\r\n\r\n")
        if not separator:
            continue
        headers = {}
        for line in header_blob.decode("latin-1", errors="replace").split("\r\n"):
            key, separator, value = line.partition(":")
            if separator:
                headers[key.strip().lower()] = value.strip()
        disposition, params = parse_content_disposition(headers.get("content-disposition", ""))
        if disposition != "form-data":
            continue
        name = params.get("name", "")
        if not name:
            continue
        filename = params.get("filename", "")
        if filename:
            files[name] = {
                "filename": filename,
                "contentType": headers.get("content-type", ""),
                "data": body,
            }
        else:
            fields[name] = body.decode("utf-8", errors="replace")
    return fields, files


def parse_single_byte_range(range_header, size):
    text = str(range_header or "").strip()
    if not text.lower().startswith("bytes=") or not isinstance(size, int) or size < 1:
        return None
    spec = text[6:].strip()
    if not spec or "," in spec or "-" not in spec:
        return None
    first, last = spec.split("-", 1)
    try:
        if first == "":
            suffix_length = int(last)
            if suffix_length <= 0:
                return "unsatisfiable"
            start = max(0, size - suffix_length)
            end = size - 1
        else:
            start = int(first)
            end = size - 1 if last == "" else int(last)
    except (TypeError, ValueError):
        return None
    if start < 0 or end < start or start >= size:
        return "unsatisfiable"
    return start, min(end, size - 1)


def board_source_event_recorder(kind, **fields):
    runtime = globals().get("RUNTIME_OBSERVABILITY")
    if not runtime:
        return None
    return runtime.record_event(kind, **fields)


def make_board_source_store():
    return board_source_store.BoardSourceStore(WORKSPACE_PATHS, event_recorder=board_source_event_recorder)


BOARD_SOURCE_STORE = make_board_source_store()


def current_board_source_store():
    global BOARD_SOURCE_STORE
    if BOARD_SOURCE_STORE.workspace_paths is not WORKSPACE_PATHS:
        BOARD_SOURCE_STORE = make_board_source_store()
    return BOARD_SOURCE_STORE


def make_workspace_index_store():
    return workspace_index_store.WorkspaceIndexStore(WORKSPACE_PATHS)


WORKSPACE_INDEX_STORE = make_workspace_index_store()


def make_board_link_resolver():
    return board_link_resolver.BoardLinkResolver(
        WORKSPACE_PATHS,
        access_plane,
        source_store=current_board_source_store(),
        refresh_on_index_change=False,
    )


BOARD_LINK_RESOLVER = make_board_link_resolver()


def make_project_preview_store():
    return project_preview_module.ProjectPreviewStore(WORKSPACE_PATHS)


PROJECT_PREVIEW_STORE = make_project_preview_store()


def current_workspace_index_store():
    global WORKSPACE_INDEX_STORE
    if WORKSPACE_INDEX_STORE.workspace_paths is not WORKSPACE_PATHS:
        WORKSPACE_INDEX_STORE = make_workspace_index_store()
    return WORKSPACE_INDEX_STORE


def current_board_link_resolver():
    global BOARD_LINK_RESOLVER
    if BOARD_LINK_RESOLVER.workspace_paths is not WORKSPACE_PATHS:
        BOARD_LINK_RESOLVER = make_board_link_resolver()
    return BOARD_LINK_RESOLVER


def current_project_preview_store():
    global PROJECT_PREVIEW_STORE
    if PROJECT_PREVIEW_STORE.workspace_paths is not WORKSPACE_PATHS:
        PROJECT_PREVIEW_STORE = make_project_preview_store()
    return PROJECT_PREVIEW_STORE


def make_asset_upload_store():
    return asset_upload.AssetUploadStore(
        WORKSPACE_PATHS,
        now_fn=lambda: now_ms(),
        max_bytes=TOMC_MAX_ASSET_UPLOAD_BYTES,
    )


ASSET_UPLOAD_STORE = make_asset_upload_store()


def current_asset_upload_store():
    global ASSET_UPLOAD_STORE
    if ASSET_UPLOAD_STORE.workspace_paths is not WORKSPACE_PATHS:
        ASSET_UPLOAD_STORE = make_asset_upload_store()
    return ASSET_UPLOAD_STORE


def current_template_catalog():
    global TEMPLATE_CATALOG
    if TEMPLATE_CATALOG.templates_dir != TEMPLATES_DIR:
        TEMPLATE_CATALOG = make_template_catalog()
    return TEMPLATE_CATALOG


METRIC_RANGES = {
    "1h": 60 * 60 * 1000,
    "24h": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
    "30d": 30 * 24 * 60 * 60 * 1000,
}
RUNTIME_OBSERVABILITY = runtime_observability.RuntimeObservabilityStore(
    now_fn=lambda: now_ms(),
    retention_ms=METRIC_RANGES["30d"],
    max_events=RUNTIME_EVENT_MAX,
    max_resource_samples=RESOURCE_HISTORY_MAX_SAMPLES,
    metrics_recorder=lambda timestamp, metrics: admin_store().record_metrics_sample(timestamp, metrics),
)


def site_locked_enabled():
    return os.environ.get("TOMC_SITE_LOCKED", "").strip().lower() in {"1", "true", "yes", "on"}


def admin_bootstrap_configured():
    return bool(os.environ.get("TOMC_ADMIN_BOOTSTRAP_USERNAME") and (
        os.environ.get("TOMC_ADMIN_BOOTSTRAP_PASSWORD") or os.environ.get("TOMC_ADMIN_BOOTSTRAP_PASSWORD_HASH")
    ))


def admin_store():
    global ADMIN_STORE_BOOTSTRAPPED
    with ADMIN_STORE_LOCK:
        ADMIN_STORE.initialize()
        if not ADMIN_STORE_BOOTSTRAPPED:
            ADMIN_STORE.bootstrap_from_env()
            ADMIN_STORE_BOOTSTRAPPED = True
    return ADMIN_STORE


def cached_account_from_session(token):
    return selfhost_account()


def clear_account_session_cache(token):
    return None


def clear_all_account_session_cache():
    return None


def make_admin_auth_gateway():
    return admin_auth_gateway.AdminAuthGateway(
        admin_store_fn=admin_store,
        bootstrap_configured_fn=admin_bootstrap_configured,
    )


ADMIN_AUTH_GATEWAY = make_admin_auth_gateway()


def current_admin_auth_gateway():
    return ADMIN_AUTH_GATEWAY


def make_admin_status_gateway():
    return admin_status_gateway.AdminStatusGateway(
        site_locked_fn=lambda: site_locked_enabled(),
        admin_counts_fn=lambda: admin_store().counts(),
        resource_snapshot_fn=lambda: collect_resource_snapshot(),
        metrics_payload_fn=admin_metrics_endpoints.metrics_payload,
        metric_ranges=METRIC_RANGES,
        pid_fn=os.getpid,
        now_ms_fn=lambda: now_ms(),
        started_at_ms=int(SERVER_STARTED_AT * 1000),
        port=PORT,
        host=HOST,
    )


ADMIN_STATUS_GATEWAY = make_admin_status_gateway()


def current_admin_status_gateway():
    return ADMIN_STATUS_GATEWAY


def make_diagnostics_gateway():
    return diagnostics_gateway.DiagnosticsGateway(
        diagnostics_adapter=diagnostics_store,
        client_errors_path=CLIENT_ERRORS_PATH,
        tool_usage_path=TOOL_USAGE_PATH,
    )


DIAGNOSTICS_GATEWAY = make_diagnostics_gateway()


def current_diagnostics_gateway():
    global DIAGNOSTICS_GATEWAY
    if (
        DIAGNOSTICS_GATEWAY.client_errors_path != CLIENT_ERRORS_PATH
        or DIAGNOSTICS_GATEWAY.tool_usage_path != TOOL_USAGE_PATH
    ):
        DIAGNOSTICS_GATEWAY = make_diagnostics_gateway()
    return DIAGNOSTICS_GATEWAY


def now_ms():
    return int(time.time() * 1000)


def record_runtime_event(kind, **fields):
    return RUNTIME_OBSERVABILITY.record_event(kind, **fields)


REALTIME_SERVER = realtime_server.RealtimeServer(
    now_fn=now_ms,
    event_recorder=record_runtime_event,
    safe_workspace_id=workspace_store.safe_workspace_id,
    ttl_ms=REALTIME_TTL_MS,
    lock_ttl_ms=LOCK_TTL_MS,
)


def realtime_payload(event_type, data):
    return REALTIME_SERVER.payload(event_type, data)


def sse_format(event_type, data):
    return REALTIME_SERVER.sse_format(event_type, data)


def realtime_channel_id(workspace_id, project_id):
    return REALTIME_SERVER.channel_id(workspace_id, project_id)


def realtime_public_project_id(channel_id, public_project_id=None):
    return REALTIME_SERVER.public_project_id(channel_id, public_project_id)


def cleanup_realtime():
    return REALTIME_SERVER.cleanup()


def presence_snapshot(project_id, public_project_id=None):
    return REALTIME_SERVER.snapshot(project_id, public_project_id)


def register_realtime_client(project_id, client_id):
    return REALTIME_SERVER.register_client(project_id, client_id)


def unregister_realtime_client(project_id, connection):
    return REALTIME_SERVER.unregister_client(project_id, connection)


def broadcast_realtime(project_id, event_type, data, exclude=None):
    return REALTIME_SERVER.broadcast(project_id, event_type, data, exclude=exclude)


def next_operation_seq(project_id):
    return REALTIME_SERVER.next_operation_seq(project_id)


def update_presence(project_id, client_id, body, public_project_id=None):
    return REALTIME_SERVER.update_presence(project_id, client_id, body, public_project_id)


def remove_presence(project_id, client_id, public_project_id=None):
    return REALTIME_SERVER.remove_presence(project_id, client_id, public_project_id)


def update_object_lock(project_id, client_id, body, public_project_id=None):
    return REALTIME_SERVER.update_object_lock(project_id, client_id, body, public_project_id)


def slugify(value):
    raw = re.sub(r"[^a-zA-Z0-9_-]+", "-", value.strip().lower())
    raw = re.sub(r"-+", "-", raw).strip("-")
    return raw or "board"


def make_project_catalog():
    return workspace_project_catalog.WorkspaceProjectCatalog(
        slugify_fn=slugify,
        safe_workspace_id_fn=workspace_store.safe_workspace_id,
        default_folder_id=DEFAULT_FOLDER_ID,
        template_folder_id=TEMPLATE_FOLDER_ID,
        now_fn=now_ms,
        token_fn=lambda project_index: access_plane.unique_board_token(project_index, now_fn=now_ms),
        ensure_access_fn=lambda project, project_index: access_plane.ensure_board_access(project, project_index, now_fn=now_ms),
    )


PROJECT_CATALOG = make_project_catalog()


def make_template_catalog():
    return template_catalog.TemplateCatalog(TEMPLATES_DIR, slugify)


TEMPLATE_CATALOG = make_template_catalog()


def sample_source():
    sample = ROOT / "example.tomc"
    if sample.exists():
        return tomc_file_format.ensure_tomc_document(sample.read_text(encoding="utf-8"), title="Main board")
    return tomc_file_format.ensure_tomc_document(":::origin #center at(0,0)\n:::\n", title="Main board")


def make_workspace_bootstrap():
    return workspace_bootstrap.WorkspaceBootstrap(
        WORKSPACE_PATHS,
        current_workspace_index_store(),
        current_board_source_store(),
        template_definitions_fn=lambda: current_template_catalog().definitions(),
        default_folder_id=DEFAULT_FOLDER_ID,
        template_folder_id=TEMPLATE_FOLDER_ID,
        safe_workspace_id_fn=workspace_store.safe_workspace_id,
        sample_source_fn=sample_source,
        token_fn=lambda project_index: access_plane.unique_board_token(project_index, now_fn=now_ms),
        ensure_access_fn=lambda project, project_index: access_plane.ensure_board_access(project, project_index, now_fn=now_ms),
        now_fn=now_ms,
        after_index_save_fn=lambda _workspace_id: current_board_link_resolver().clear(),
    )


WORKSPACE_BOOTSTRAP = make_workspace_bootstrap()


def current_workspace_bootstrap():
    global WORKSPACE_BOOTSTRAP
    if WORKSPACE_BOOTSTRAP.workspace_paths is not WORKSPACE_PATHS:
        WORKSPACE_BOOTSTRAP = make_workspace_bootstrap()
    return WORKSPACE_BOOTSTRAP


def load_index(workspace_id=None):
    ensure_storage(workspace_id)
    return current_workspace_index_store().load(workspace_id)


def project_preview(project_id, workspace_id=None):
    return current_project_preview_store().preview(project_id, workspace_id)


def save_index(index, workspace_id=None):
    current_workspace_index_store().save(index, workspace_id)
    current_board_link_resolver().clear()
    current_project_preview_store().clear()


def make_realtime_gateway():
    return realtime_gateway.RealtimeGateway(
        realtime=REALTIME_SERVER,
        load_index_fn=load_index,
        save_index_fn=save_index,
        source_store=current_board_source_store(),
        now_fn=now_ms,
        event_recorder=record_runtime_event,
        time_fn=time.time,
    )


REALTIME_GATEWAY = make_realtime_gateway()


def current_realtime_gateway():
    global REALTIME_GATEWAY
    if REALTIME_GATEWAY.realtime is not REALTIME_SERVER or REALTIME_GATEWAY.source_store is not current_board_source_store():
        REALTIME_GATEWAY = make_realtime_gateway()
    return REALTIME_GATEWAY


def make_realtime_context_resolver():
    return realtime_context_resolver.RealtimeContextResolver(
        access_adapter=access_plane,
        find_project_by_share_id_fn=lambda share_id, include_source=True: find_project_by_share_id(
            share_id,
            include_source=include_source,
        ),
        load_index_fn=load_index,
        source_store=current_board_source_store(),
        channel_id_fn=realtime_channel_id,
    )


REALTIME_CONTEXT_RESOLVER = make_realtime_context_resolver()


def current_realtime_context_resolver():
    global REALTIME_CONTEXT_RESOLVER
    if REALTIME_CONTEXT_RESOLVER.source_store is not current_board_source_store():
        REALTIME_CONTEXT_RESOLVER = make_realtime_context_resolver()
    return REALTIME_CONTEXT_RESOLVER


def make_workspace_project_read():
    return workspace_project_read.WorkspaceProjectRead(
        load_index_fn=load_index,
        source_store=current_board_source_store(),
        preview_fn=project_preview,
    )


WORKSPACE_PROJECT_READ = make_workspace_project_read()


def current_workspace_project_read():
    global WORKSPACE_PROJECT_READ
    if WORKSPACE_PROJECT_READ.source_store is not current_board_source_store():
        WORKSPACE_PROJECT_READ = make_workspace_project_read()
    return WORKSPACE_PROJECT_READ


def make_workspace_project_service():
    return workspace_project_service.WorkspaceProjectService(
        project_catalog=PROJECT_CATALOG,
        source_store=current_board_source_store(),
        load_index_fn=load_index,
        save_index_fn=save_index,
        load_index_with_previews_fn=lambda workspace_id: current_workspace_project_read().index_with_previews(workspace_id)["payload"],
        sample_source_fn=sample_source,
        now_fn=now_ms,
        channel_id_fn=realtime_channel_id,
        broadcast_fn=broadcast_realtime,
    )


WORKSPACE_PROJECT_SERVICE = make_workspace_project_service()


def current_workspace_project_service():
    global WORKSPACE_PROJECT_SERVICE
    if WORKSPACE_PROJECT_SERVICE.source_store is not current_board_source_store():
        WORKSPACE_PROJECT_SERVICE = make_workspace_project_service()
    return WORKSPACE_PROJECT_SERVICE


def make_public_board_gateway():
    return public_board_gateway.PublicBoardGateway(
        find_project_by_share_id_fn=lambda share_id: find_project_by_share_id(share_id),
        access_adapter=access_plane,
        project_service=current_workspace_project_service(),
    )


PUBLIC_BOARD_GATEWAY = make_public_board_gateway()


def current_public_board_gateway():
    global PUBLIC_BOARD_GATEWAY
    if PUBLIC_BOARD_GATEWAY.project_service is not current_workspace_project_service():
        PUBLIC_BOARD_GATEWAY = make_public_board_gateway()
    return PUBLIC_BOARD_GATEWAY


def ensure_storage(workspace_id=None):
    DIAGNOSTICS_DIR.mkdir(parents=True, exist_ok=True)
    current_workspace_bootstrap().ensure(workspace_id)


def find_project_by_share_id(share_id, include_source=True):
    return current_board_link_resolver().find_project_by_share_id(share_id, include_source=include_source)


def realtime_capacity_summary():
    return REALTIME_SERVER.capacity_summary(admin_metrics.clean_metric_number)


def admin_db_size():
    return 0


class ServerResourceSnapshotContext:
    @property
    def metric_ranges(self):
        return METRIC_RANGES

    @property
    def resource_sample_interval_ms(self):
        return RESOURCE_SAMPLE_INTERVAL_MS

    def now_ms(self):
        return now_ms()

    def load_average(self):
        return HOST_RESOURCE_PROBE.load_average()

    def cpu_usage_percent(self):
        return HOST_RESOURCE_PROBE.cpu_usage_percent(RUNTIME_OBSERVABILITY.update_cpu_sample)

    def memory_resources(self):
        return HOST_RESOURCE_PROBE.memory_resources()

    def disk_resources(self):
        return HOST_RESOURCE_PROBE.disk_resources()

    def app_process_resources(self):
        return HOST_RESOURCE_PROBE.app_process_resources(SERVER_STARTED_AT)

    def processes_by_uid(self):
        return HOST_RESOURCE_PROBE.processes_by_uid()

    def read_tool_entries(self):
        return diagnostics_store.read_jsonl_entries(TOOL_USAGE_PATH, diagnostics_store.TOOL_USAGE_MAX_LINES)

    def read_client_errors(self):
        return diagnostics_store.read_jsonl_entries(CLIENT_ERRORS_PATH, diagnostics_store.CLIENT_ERROR_MAX_LINES)

    def runtime_events(self, kind, window_ms):
        return RUNTIME_OBSERVABILITY.events(kind, window_ms)

    def realtime_capacity_summary(self):
        return realtime_capacity_summary()

    def board_inventory(self):
        return BOARD_INVENTORY_STORE.collect(WORKSPACE_PATHS, preview_fn=project_preview)

    def admin_counts(self):
        return admin_store().counts()

    def admin_db_size(self):
        return admin_db_size()

    def append_resource_history(self, timestamp, metrics):
        return RUNTIME_OBSERVABILITY.append_resource_history(timestamp, metrics)


def collect_resource_snapshot():
    return admin_resources.collect_resource_snapshot(ServerResourceSnapshotContext())


class Handler(BaseHTTPRequestHandler):
    server_version = "BoardMarkdownServer/0.1"

    def begin_request(self, method):
        return request_telemetry.begin_request(self, method, self.path, now_fn=time.time)

    def do_GET(self):
        parsed = self.begin_request("GET")
        if parsed.path == "/api/health":
            self.send_json({"ok": True})
            return
        if parsed.path == "/api/access/session":
            self.handle_access_session()
            return
        public_match = re.match(r"^/api/public/projects/([^/]+)$", parsed.path)
        if public_match:
            self.handle_public_project(public_match.group(1))
            return
        if parsed.path in {"/admin", "/admin/login"}:
            self.handle_admin_page()
            return
        if parsed.path.startswith("/admin_static/"):
            self.serve_admin_static(parsed.path)
            return
        if parsed.path == "/api/admin/session":
            self.handle_admin_session()
            return
        if parsed.path == "/api/admin/health":
            self.handle_admin_health()
            return
        if parsed.path == "/api/admin/resources":
            self.handle_admin_resources()
            return
        if parsed.path.startswith("/admin/api/metrics/"):
            self.handle_admin_metrics(parsed)
            return
        if parsed.path == "/api/admin/client-errors":
            self.handle_admin_diagnostics_read("client-errors", parsed)
            return
        if parsed.path == "/api/admin/tool-usage":
            self.handle_admin_diagnostics_read("tool-usage", parsed)
            return
        if self.should_block_site_path(parsed):
            self.serve_site_locked(parsed.path)
            return
        if parsed.path == "/api/realtime":
            self.handle_realtime_stream(parsed)
            return
        if parsed.path == "/api/link-preview":
            self.handle_link_preview(parsed)
            return
        if parsed.path == "/api/client-errors":
            self.handle_get_client_errors(parsed)
            return
        if parsed.path == "/api/tool-usage":
            self.handle_get_tool_usage(parsed)
            return
        if parsed.path == "/api/projects":
            self.handle_list_projects()
            return
        if parsed.path.startswith("/api/projects/"):
            self.handle_get_project(parsed.path.rsplit("/", 1)[-1])
            return
        self.serve_static(parsed.path, query=parsed.query)

    def do_HEAD(self):
        parsed = self.begin_request("HEAD")
        if parsed.path == "/api/health":
            self.send_json({"ok": True}, body=False)
            return
        if parsed.path == "/api/access/session":
            self.handle_access_session(body=False)
            return
        public_match = re.match(r"^/api/public/projects/([^/]+)$", parsed.path)
        if public_match:
            self.handle_public_project(public_match.group(1), body=False)
            return
        if parsed.path in {"/admin", "/admin/login"}:
            self.handle_admin_page(body=False)
            return
        if parsed.path.startswith("/admin_static/"):
            self.serve_admin_static(parsed.path, body=False)
            return
        if self.should_block_site_path(parsed):
            self.serve_site_locked(parsed.path, body=False)
            return
        if parsed.path == "/api/projects":
            self.handle_list_projects(body=False)
            return
        if parsed.path.startswith("/api/projects/"):
            self.handle_get_project(parsed.path.rsplit("/", 1)[-1], body=False)
            return
        self.serve_static(parsed.path, body=False, query=parsed.query)

    def do_POST(self):
        parsed = self.begin_request("POST")
        try:
            self.dispatch_post(parsed)
        except json_request_body.JsonBodyReadError as error:
            record_runtime_event(
                "api_request",
                method=getattr(self, "tomc_request_method", ""),
                path=getattr(self, "tomc_request_path", ""),
                bytesIn=error.bytes_in,
                declaredBytes=error.declared_bytes,
                rejected=True,
                error=error.payload.get("error", "json_body_error"),
            )
            self.send_json(error.payload, error.status)

    def do_PATCH(self):
        parsed = self.begin_request("PATCH")
        try:
            self.dispatch_patch(parsed)
        except json_request_body.JsonBodyReadError as error:
            record_runtime_event(
                "api_request",
                method=getattr(self, "tomc_request_method", ""),
                path=getattr(self, "tomc_request_path", ""),
                bytesIn=error.bytes_in,
                declaredBytes=error.declared_bytes,
                rejected=True,
                error=error.payload.get("error", "json_body_error"),
            )
            self.send_json(error.payload, error.status)

    def dispatch_post(self, parsed):
        if parsed.path == "/api/access/logout":
            self.handle_access_logout()
            return
        if parsed.path == "/api/admin/login":
            self.handle_admin_login()
            return
        if parsed.path == "/api/admin/logout":
            self.handle_admin_logout()
            return
        if self.should_block_site_path(parsed):
            self.serve_site_locked(parsed.path)
            return
        if parsed.path == "/api/assets":
            self.handle_asset_upload()
            return
        if parsed.path == "/api/realtime/presence":
            self.handle_realtime_presence()
            return
        if parsed.path == "/api/realtime/leave":
            self.handle_realtime_leave()
            return
        if parsed.path == "/api/realtime/lock":
            self.handle_realtime_lock()
            return
        if parsed.path == "/api/realtime/operation":
            self.handle_realtime_operation()
            return
        if parsed.path == "/api/client-errors":
            self.handle_client_error()
            return
        if parsed.path == "/api/tool-usage":
            self.handle_tool_usage()
            return
        if parsed.path == "/api/folders":
            self.handle_create_folder()
            return
        if parsed.path == "/api/projects":
            self.handle_create_project()
            return
        match = re.match(r"^/api/projects/([^/]+)/duplicate$", parsed.path)
        if match:
            self.handle_duplicate_project(match.group(1))
            return
        self.send_api_error(404)

    def dispatch_patch(self, parsed):
        self.send_api_error(404)

    def do_PUT(self):
        parsed = self.begin_request("PUT")
        try:
            self.dispatch_put(parsed)
        except json_request_body.JsonBodyReadError as error:
            record_runtime_event(
                "api_request",
                method=getattr(self, "tomc_request_method", ""),
                path=getattr(self, "tomc_request_path", ""),
                bytesIn=error.bytes_in,
                declaredBytes=error.declared_bytes,
                rejected=True,
                error=error.payload.get("error", "json_body_error"),
            )
            self.send_json(error.payload, error.status)

    def dispatch_put(self, parsed):
        if self.should_block_site_path(parsed):
            self.serve_site_locked(parsed.path)
            return
        public_match = re.match(r"^/api/public/projects/([^/]+)$", parsed.path)
        if public_match:
            self.handle_update_public_project(public_match.group(1))
            return
        match = re.match(r"^/api/folders/([^/]+)$", parsed.path)
        if match:
            self.handle_update_folder(match.group(1))
            return
        match = re.match(r"^/api/projects/([^/]+)$", parsed.path)
        if match:
            self.handle_update_project(match.group(1))
            return
        self.send_api_error(404)

    def do_DELETE(self):
        parsed = self.begin_request("DELETE")
        if self.should_block_site_path(parsed):
            self.serve_site_locked(parsed.path)
            return
        match = re.match(r"^/api/folders/([^/]+)$", parsed.path)
        if match:
            self.handle_delete_folder(match.group(1))
            return
        match = re.match(r"^/api/projects/([^/]+)$", parsed.path)
        if match:
            self.handle_delete_project(match.group(1))
            return
        self.send_api_error(404)

    def request_context(self):
        return {
            "ip": self.client_address[0] if self.client_address else "",
            "userAgent": self.headers.get("user-agent", "")[:240],
        }

    def admin_session_token(self):
        return session_cookie.token_from_cookie_header(self.headers.get("cookie", ""), ADMIN_COOKIE_NAME)

    def user_session_token(self):
        return session_cookie.token_from_cookie_header(self.headers.get("cookie", ""), USER_COOKIE_NAME)

    def request_account(self):
        return cached_account_from_session(self.user_session_token())

    def require_account(self):
        result = self.resolve_private_workspace_access()
        return result["account"] if result else None

    def resolve_private_workspace_access(self):
        result = private_workspace_access.resolve(
            self.request_account(),
            token_present=bool(self.user_session_token()),
        )
        if result["ok"]:
            return result
        self.send_json(
            result["payload"],
            result["status"],
            clear_user_cookie=result.get("clearUserCookie", False),
        )
        return None

    def require_workspace_id(self):
        result = self.resolve_private_workspace_access()
        if not result:
            return None
        return result["workspaceId"]

    def require_admin(self):
        response = current_admin_auth_gateway().require_admin(self.admin_session_token())
        admin = response.get("admin")
        if not admin:
            self.send_api_result(response)
            return None
        return admin

    def public_share_id(self, parsed):
        return access_plane.public_share_id(parsed.path, parse_qs(parsed.query))

    def should_block_site_path(self, parsed):
        path = parsed.path
        return access_plane.should_block_site_path(
            path,
            site_locked=site_locked_enabled(),
            has_account=bool(self.request_account()),
            has_user_token=bool(self.user_session_token()),
            public_share_id=self.public_share_id(parsed),
        )

    def set_admin_cookie(self, token, expires_at):
        self.send_header(
            "Set-Cookie",
            session_cookie.session_cookie_header(
                ADMIN_COOKIE_NAME,
                token,
                expires_at,
                now_ms(),
                secure=os.environ.get("TOMC_ADMIN_COOKIE_SECURE", "").strip() == "1",
            ),
        )

    def clear_admin_cookie(self):
        self.send_header("Set-Cookie", session_cookie.clear_cookie_header(ADMIN_COOKIE_NAME))

    def set_user_cookie(self, token, expires_at):
        self.send_header(
            "Set-Cookie",
            session_cookie.session_cookie_header(
                USER_COOKIE_NAME,
                token,
                expires_at,
                now_ms(),
                secure=os.environ.get("TOMC_USER_COOKIE_SECURE", "").strip() == "1",
            ),
        )

    def clear_user_cookie(self):
        self.send_header("Set-Cookie", session_cookie.clear_cookie_header(USER_COOKIE_NAME))

    def handle_admin_page(self, body=True):
        self.serve_admin_static("/admin_static/admin.html", body=body)

    def serve_admin_static(self, path, body=True):
        started = time.time()
        response = admin_static_delivery.resolve_response(ADMIN_STATIC_DIR, path)
        if response["status"] != 200:
            static_response_telemetry.record(
                record_runtime_event,
                method=getattr(self, "tomc_request_method", ""),
                path=f"admin_static/{response.get('clean', '')}",
                status=response["status"],
                started_at=started,
                now_fn=time.time,
                bytes_out=0,
                raw_bytes=0,
                gzip=False,
                cache_hit=False,
                cache_control="",
            )
            self.send_error(response["status"])
            return
        file_path = response["path"]
        self.send_response(200)
        self.send_header("Content-Type", response["contentType"])
        self.send_header("Cache-Control", response["cacheControl"])
        self.send_header("Content-Length", str(response["size"]))
        static_response_telemetry.record(
            record_runtime_event,
            method=getattr(self, "tomc_request_method", ""),
            path=f"admin_static/{response['clean']}",
            status=200,
            started_at=started,
            now_fn=time.time,
            bytes_out=response["size"] if body else 0,
            raw_bytes=response["size"],
            gzip=False,
            cache_hit=False,
            cache_control=response["cacheControl"],
        )
        self.end_headers()
        if body:
            with file_path.open("rb") as source:
                self.wfile.write(source.read())

    def serve_site_locked(self, path, body=True):
        stale_user_cookie = bool(self.user_session_token() and not self.request_account())
        if path.startswith("/api/"):
            self.send_json(
                {"ok": False, "error": "access_required", "sessionExpired": stale_user_cookie},
                403,
                body=body,
                clear_user_cookie=stale_user_cookie,
            )
            return
        raw = b"<!doctype html><meta charset=\"utf-8\"><title>TOMC access</title><h1>TOMC access is restricted</h1>"
        self.send_response(403)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store, max-age=0")
        if stale_user_cookie:
            self.clear_user_cookie()
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        if body:
            self.wfile.write(raw)

    def handle_admin_session(self):
        response = current_admin_auth_gateway().session(self.admin_session_token())
        self.send_api_result(response)

    def handle_admin_login(self):
        response = current_admin_auth_gateway().login(self.read_json(), self.request_context())
        self.send_api_result(response)

    def handle_admin_logout(self):
        response = current_admin_auth_gateway().logout(self.admin_session_token())
        self.send_api_result(response)

    def handle_access_session(self, body=True):
        payload = access_plane.session_payload(selfhost_account(), token_present=bool(self.user_session_token()))
        self.send_json(payload, body=body)

    def handle_access_logout(self):
        self.send_json({"ok": True}, clear_user_cookie=True)

    def handle_public_project(self, share_id, body=True):
        token = self.user_session_token()
        account = self.request_account()
        response = current_public_board_gateway().get_public_project(
            share_id,
            account=account,
            token_present=bool(token),
        )
        self.send_api_result(response, body=body)

    def handle_update_public_project(self, share_id):
        token = self.user_session_token()
        account = self.request_account()
        body = self.read_json()
        response = current_public_board_gateway().update_public_project(
            share_id,
            body,
            account=account,
            token_present=bool(token),
        )
        self.send_api_result(response)

    def handle_admin_health(self):
        admin = self.require_admin()
        if not admin:
            return
        response = current_admin_status_gateway().health()
        self.send_api_result(response)

    def handle_admin_resources(self):
        admin = self.require_admin()
        if not admin:
            return
        response = current_admin_status_gateway().resources()
        self.send_api_result(response)

    def handle_admin_metrics(self, parsed):
        admin = self.require_admin()
        if not admin:
            return
        query = parse_qs(parsed.query)
        response = current_admin_status_gateway().metrics(parsed.path, query)
        self.send_api_result(response)

    def handle_admin_diagnostics_read(self, kind, parsed):
        admin = self.require_admin()
        if not admin:
            return
        query = parse_qs(parsed.query)
        payload = admin_diagnostics.read_diagnostics_payload(
            kind,
            query,
            readers=current_diagnostics_gateway().admin_readers(),
        )
        status = payload.pop("status", 200)
        self.send_json(payload, status)

    def handle_list_projects(self, body=True):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        result = current_workspace_project_read().index_with_previews(workspace_id)
        self.send_api_result(result, body=body)

    def handle_get_project(self, project_id, body=True):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        result = current_workspace_project_read().project_with_source(workspace_id, project_id)
        self.send_api_result(result, body=body)

    def handle_link_preview(self, parsed):
        query = parse_qs(parsed.query)
        url = str((query.get("url") or [""])[0]).strip()
        if not url:
            self.send_api_error(400)
            return
        self.send_json(link_preview.link_preview_for_url(
            url,
            cache=LINK_PREVIEW_CACHE,
            now_fn=now_ms,
            ttl_ms=LINK_PREVIEW_TTL_MS,
            max_bytes=LINK_PREVIEW_MAX_BYTES,
        ))

    def handle_get_client_errors(self, parsed):
        admin = self.require_admin()
        if not admin:
            return
        query = parse_qs(parsed.query)
        response = current_diagnostics_gateway().client_errors(query)
        self.send_api_result(response)

    def handle_client_error(self):
        response = current_diagnostics_gateway().append_client_error(self.read_json())
        self.send_api_result(response)

    def handle_get_tool_usage(self, parsed):
        admin = self.require_admin()
        if not admin:
            return
        query = parse_qs(parsed.query)
        response = current_diagnostics_gateway().tool_usage(query)
        self.send_api_result(response)

    def handle_tool_usage(self):
        response = current_diagnostics_gateway().append_tool_usage(self.read_json())
        self.send_api_result(response)

    def realtime_share_id_from_query(self, query):
        return realtime_gateway.share_id_from_query(query)

    def realtime_share_id_from_body(self, body):
        return realtime_gateway.share_id_from_body(body)

    def resolve_realtime_context(self, project_id, share_id="", require_edit=False):
        token = self.user_session_token()
        response = current_realtime_context_resolver().resolve(
            project_id,
            share_id=share_id,
            account=self.request_account(),
            token_present=bool(token),
            require_edit=require_edit,
        )
        if response["context"]:
            return response["context"]
        self.send_api_result(response)
        return None

    def handle_realtime_stream(self, parsed):
        query = parse_qs(parsed.query)
        identity = realtime_gateway.client_identity_from_query(query)
        if not realtime_gateway.valid_client_identity(identity):
            self.send_api_error(400)
            return
        project_id = identity["projectId"]
        client_id = identity["clientId"]
        context = self.resolve_realtime_context(project_id, self.realtime_share_id_from_query(query))
        if not context:
            return
        stream = current_realtime_gateway().open_stream(context, client_id)
        queue = stream["queue"]
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "keep-alive")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()
        try:
            self.wfile.write(stream["hello"])
            self.wfile.flush()
            while True:
                try:
                    message = queue.get(timeout=15)
                except Empty:
                    message = b": keepalive\n\n"
                self.wfile.write(message)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            pass
        finally:
            current_realtime_gateway().close_stream(context, queue)

    def handle_realtime_presence(self):
        body = self.read_json()
        identity = realtime_gateway.client_identity_from_body(body)
        if not realtime_gateway.valid_client_identity(identity):
            self.send_api_error(400)
            return
        project_id = identity["projectId"]
        client_id = identity["clientId"]
        current_realtime_gateway().record_message_in("presence", project_id, client_id, body)
        context = self.resolve_realtime_context(project_id, self.realtime_share_id_from_body(body))
        if not context:
            return
        self.send_json(current_realtime_gateway().handle_presence(context, client_id, body))

    def handle_realtime_leave(self):
        body = self.read_json()
        identity = realtime_gateway.client_identity_from_body(body)
        if not realtime_gateway.valid_client_identity(identity):
            self.send_api_error(400)
            return
        project_id = identity["projectId"]
        client_id = identity["clientId"]
        current_realtime_gateway().record_message_in("leave", project_id, client_id, body)
        context = self.resolve_realtime_context(project_id, self.realtime_share_id_from_body(body))
        if not context:
            return
        self.send_json(current_realtime_gateway().handle_leave(context, client_id, body))

    def handle_realtime_lock(self):
        body = self.read_json()
        identity = realtime_gateway.client_identity_from_body(body)
        if not realtime_gateway.valid_client_identity(identity):
            self.send_api_error(400)
            return
        project_id = identity["projectId"]
        client_id = identity["clientId"]
        current_realtime_gateway().record_message_in("lock", project_id, client_id, body)
        context = self.resolve_realtime_context(project_id, self.realtime_share_id_from_body(body), require_edit=True)
        if not context:
            return
        self.send_json(current_realtime_gateway().handle_lock(context, client_id, body))

    def handle_realtime_operation(self):
        started = time.time()
        body = self.read_json()
        identity = realtime_gateway.client_identity_from_body(body)
        operation = body.get("operation")
        if not realtime_gateway.valid_client_identity(identity) or not isinstance(operation, dict):
            self.send_api_error(400)
            return
        project_id = identity["projectId"]
        client_id = identity["clientId"]
        current_realtime_gateway().record_operation_in(project_id, client_id, operation)
        context = self.resolve_realtime_context(project_id, self.realtime_share_id_from_body(body), require_edit=True)
        if not context:
            return
        response = current_realtime_gateway().handle_operation(context, client_id, body, started_at=started)
        self.send_api_result(response)

    def handle_create_folder(self):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        body = self.read_json()
        name = str(body.get("name") or "New folder").strip() or "New folder"
        result = current_workspace_project_service().create_folder(workspace_id, name)
        self.send_api_result(result)

    def handle_asset_upload(self):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        body = self.read_asset_upload_body()
        if isinstance(body, dict) and body.get("__api_result"):
            self.send_api_result(body["__api_result"])
            return
        result = current_asset_upload_store().upload(
            workspace_id,
            body,
        )
        self.send_api_result(result)

    def handle_update_folder(self, folder_id):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        body = self.read_json()
        result = current_workspace_project_service().update_folder(workspace_id, folder_id, body)
        self.send_api_result(result)

    def handle_delete_folder(self, folder_id):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        result = current_workspace_project_service().delete_folder(workspace_id, folder_id)
        self.send_api_result(result)

    def handle_create_project(self):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        body = self.read_json()
        result = current_workspace_project_service().create_project(workspace_id, body)
        self.send_api_result(result)

    def handle_duplicate_project(self, project_id):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        body = self.read_json()
        result = current_workspace_project_service().duplicate_project(workspace_id, project_id, body)
        self.send_api_result(result)

    def handle_update_project(self, project_id):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        body = self.read_json()
        result = current_workspace_project_service().update_project(workspace_id, project_id, body)
        self.send_api_result(result)

    def handle_delete_project(self, project_id):
        workspace_id = self.require_workspace_id()
        if not workspace_id:
            return
        result = current_workspace_project_service().delete_project(workspace_id, project_id)
        self.send_api_result(result)

    def serve_static(self, path, body=True, query=""):
        started = time.time()
        clean = unquote(path.lstrip("/") or "index.html")
        file_path = (ROOT / clean).resolve()
        if ROOT not in file_path.parents and file_path != ROOT:
            static_response_telemetry.record(
                record_runtime_event,
                method=getattr(self, "tomc_request_method", ""),
                path=clean,
                status=403,
                started_at=started,
                now_fn=time.time,
                bytes_out=0,
                raw_bytes=0,
                gzip=False,
                cache_hit=False,
                cache_control="",
            )
            self.send_error(403)
            return
        if file_path.is_dir():
            file_path = file_path / "index.html"
        if not file_path.exists():
            fallback_path = legacy_uploaded_asset_path(clean)
            if fallback_path:
                file_path = fallback_path
            else:
                static_response_telemetry.record(
                    record_runtime_event,
                    method=getattr(self, "tomc_request_method", ""),
                    path=clean,
                    status=404,
                    started_at=started,
                    now_fn=time.time,
                    bytes_out=0,
                    raw_bytes=0,
                    gzip=False,
                    cache_hit=False,
                    cache_control="",
                )
                self.send_error(404)
                return
        if not file_path.exists():
            static_response_telemetry.record(
                record_runtime_event,
                method=getattr(self, "tomc_request_method", ""),
                path=clean,
                status=404,
                started_at=started,
                now_fn=time.time,
                bytes_out=0,
                raw_bytes=0,
                gzip=False,
                cache_hit=False,
                cache_control="",
            )
            self.send_error(404)
            return
        policy = static_delivery.static_response_policy(file_path, self.headers, query=query)
        content_type = policy["content_type"]
        etag = policy["etag"]
        last_modified = policy["last_modified"]
        cache_control = policy["cache_control"]
        if policy["not_modified"]:
            self.send_response(304)
            self.send_header("Cache-Control", cache_control)
            if etag:
                self.send_header("ETag", etag)
            if last_modified:
                self.send_header("Last-Modified", last_modified)
            static_response_telemetry.record(
                record_runtime_event,
                method=getattr(self, "tomc_request_method", ""),
                path=clean,
                status=304,
                started_at=started,
                now_fn=time.time,
                bytes_out=0,
                raw_bytes=policy["size"],
                gzip=False,
                cache_hit=False,
                cache_control=cache_control,
            )
            self.end_headers()
            return
        raw_size = policy["size"]
        gzip_static = policy["gzip"]
        range_request = parse_single_byte_range(self.headers.get("Range"), raw_size)
        if range_request == "unsatisfiable":
            self.send_response(416)
            self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", cache_control)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes */{raw_size}")
            self.send_header("Content-Length", "0")
            if etag:
                self.send_header("ETag", etag)
            if last_modified:
                self.send_header("Last-Modified", last_modified)
            static_response_telemetry.record(
                record_runtime_event,
                method=getattr(self, "tomc_request_method", ""),
                path=clean,
                status=416,
                started_at=started,
                now_fn=time.time,
                bytes_out=0,
                raw_bytes=raw_size,
                gzip=False,
                cache_hit=False,
                cache_control=cache_control,
            )
            self.end_headers()
            return
        if range_request:
            range_start, range_end = range_request
            range_length = range_end - range_start + 1
            self.send_response(206)
            self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", cache_control)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {range_start}-{range_end}/{raw_size}")
            self.send_header("Content-Length", str(range_length))
            if etag:
                self.send_header("ETag", etag)
            if last_modified:
                self.send_header("Last-Modified", last_modified)
            static_response_telemetry.record(
                record_runtime_event,
                method=getattr(self, "tomc_request_method", ""),
                path=clean,
                status=206,
                started_at=started,
                now_fn=time.time,
                bytes_out=range_length if body else 0,
                raw_bytes=raw_size,
                gzip=False,
                cache_hit=False,
                cache_control=cache_control,
            )
            self.end_headers()
            if not body:
                return
            with file_path.open("rb") as source:
                source.seek(range_start)
                remaining = range_length
                while remaining > 0:
                    chunk = source.read(min(1024 * 1024, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
            return
        payload = b""
        cache_hit = False
        if gzip_static:
            payload_result = STATIC_ASSET_CACHE.payload_result_for(file_path, gzip_enabled=True)
            payload = payload_result["payload"]
            cache_hit = bool(payload_result["cacheHit"])
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", cache_control)
        if etag:
            self.send_header("ETag", etag)
        if last_modified:
            self.send_header("Last-Modified", last_modified)
        if gzip_static:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", policy["vary"])
            self.send_header("Content-Length", str(len(payload)))
        else:
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(raw_size))
        static_response_telemetry.record(
            record_runtime_event,
            method=getattr(self, "tomc_request_method", ""),
            path=clean,
            status=200,
            started_at=started,
            now_fn=time.time,
            bytes_out=(len(payload) if gzip_static else raw_size) if body else 0,
            raw_bytes=raw_size,
            gzip=bool(gzip_static),
            cache_hit=cache_hit,
            cache_control=cache_control,
        )
        self.end_headers()
        if not body:
            return
        if gzip_static:
            self.wfile.write(payload)
            return
        self.wfile.write(STATIC_ASSET_CACHE.payload_for(file_path, gzip_enabled=False))

    def read_json(self):
        result = json_request_body.read_json_body(
            self.headers,
            self.rfile.read,
            max_bytes=JSON_BODY_MAX_BYTES,
        )
        if result["bytesIn"] <= 0:
            return result["payload"]
        record_runtime_event(
            "api_request",
            method=getattr(self, "tomc_request_method", ""),
            path=getattr(self, "tomc_request_path", ""),
            bytesIn=result["bytesIn"],
        )
        return result["payload"]

    def read_asset_upload_body(self):
        content_type, params = parse_content_type_params(self.headers.get("Content-Type", ""))
        if content_type != "multipart/form-data":
            return self.read_json()
        try:
            size = int(self.headers.get("Content-Length", "0") or "0")
        except ValueError:
            return {"__api_result": {"status": 400, "payload": {"error": "invalid_content_length"}}}
        max_body = current_asset_upload_store().max_bytes + (1024 * 1024)
        if size <= 0:
            return {"__api_result": {"status": 400}}
        if size > max_body:
            return {"__api_result": {"status": 413, "payload": {"error": "asset_too_large", "maxBytes": current_asset_upload_store().max_bytes}}}
        boundary = params.get("boundary", "").encode("latin-1", errors="ignore")
        if not boundary:
            return {"__api_result": {"status": 400, "payload": {"error": "missing_multipart_boundary"}}}
        raw = self.rfile.read(size)
        record_runtime_event(
            "api_request",
            method=getattr(self, "tomc_request_method", ""),
            path=getattr(self, "tomc_request_path", ""),
            bytesIn=len(raw),
        )
        fields, files = parse_multipart_form(raw, boundary)
        file_part = files.get("file") or next(iter(files.values()), None)
        if not file_part:
            return {"__api_result": {"status": 400, "payload": {"error": "missing_file"}}}
        return {
            "name": fields.get("name") or file_part.get("filename") or "",
            "type": fields.get("type") or file_part.get("contentType") or "",
            "data": file_part.get("data") or b"",
        }

    def send_json(self, data, status=200, body=True, clear_user_cookie=False, set_admin_cookie=None, clear_admin_cookie=False, set_user_cookie=None):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        started = getattr(self, "tomc_request_started_at", None)
        duration_ms = round((time.time() - started) * 1000, 3) if started else 0
        record_runtime_event(
            "api_response",
            method=getattr(self, "tomc_request_method", ""),
            path=getattr(self, "tomc_request_path", ""),
            status=status,
            durationMs=duration_ms,
            bytesOut=len(raw),
        )
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Vary", "Cookie")
        if set_admin_cookie:
            self.set_admin_cookie(set_admin_cookie["token"], set_admin_cookie["expiresAt"])
        if clear_admin_cookie:
            self.clear_admin_cookie()
        if set_user_cookie:
            self.set_user_cookie(set_user_cookie["token"], set_user_cookie["expiresAt"])
        if clear_user_cookie:
            self.clear_user_cookie()
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        if body:
            self.wfile.write(raw)

    def send_api_error(self, status, error=None, body=True):
        self.send_json(api_error_response.payload_for(status, error), status, body=body)

    def send_api_result(self, result, body=True):
        response = api_result_transport.plan(result, body=body)
        if response["kind"] == "api_error":
            self.send_api_error(response["status"], body=response["body"])
            return False
        self.send_json(
            response["payload"],
            response["status"],
            body=response["body"],
            set_admin_cookie=response.get("setAdminCookie"),
            clear_admin_cookie=response.get("clearAdminCookie", False),
            set_user_cookie=response.get("setUserCookie"),
            clear_user_cookie=response.get("clearUserCookie", False),
        )
        return True

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    try:
        ensure_storage()
        httpd = ThreadingHTTPServer((HOST, PORT), Handler)
        (ROOT / "server-state.log").write_text(f"serving {httpd.server_address!r} pid={os.getpid()}\n", encoding="utf-8")
        httpd.serve_forever()
        (ROOT / "server-state.log").write_text("serve_forever returned\n", encoding="utf-8")
    except Exception as error:
        try:
            (ROOT / "server-crash.log").write_text(repr(error), encoding="utf-8")
        except Exception:
            pass
        raise
