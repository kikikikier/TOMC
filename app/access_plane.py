import secrets
import time


def session_payload(account, token_present=False):
    session_expired = bool(token_present and not account)
    return {
        "ok": True,
        "authenticated": bool(account),
        "account": account,
        "userId": account["id"] if account else None,
        "sessionExpired": session_expired,
    }


def public_share_id(path, query):
    if path not in {"/", "/index.html"}:
        return ""
    values = query.get("board") or query.get("share") or [""]
    return str(values[0] if values else "").strip()


def new_board_token():
    return secrets.token_urlsafe(12).replace("-", "").replace("_", "")[:16]


def existing_board_tokens(index):
    tokens = set()
    for project in index.get("projects", []):
        if project.get("shareId"):
            tokens.add(str(project.get("shareId")))
        access = project.get("access") if isinstance(project.get("access"), dict) else {}
        for value in access.values():
            if value:
                tokens.add(str(value))
    return tokens


def unique_board_token(index, token_factory=None, now_fn=None):
    used = existing_board_tokens(index)
    token_factory = token_factory or new_board_token
    for _ in range(20):
        candidate = str(token_factory() or "").strip()
        if candidate and candidate not in used:
            return candidate
    now_fn = now_fn or (lambda: int(time.time() * 1000))
    return f"share{int(now_fn())}"


def ensure_board_access(project, index, token_factory=None, now_fn=None):
    changed = False
    if not project.get("shareId"):
        project["shareId"] = unique_board_token(index, token_factory=token_factory, now_fn=now_fn)
        changed = True
    if not isinstance(project.get("access"), dict):
        project["access"] = {}
        changed = True
    access = project["access"]
    if not access.get("view"):
        access["view"] = project["shareId"]
        changed = True
    if not access.get("edit"):
        access["edit"] = unique_board_token(index, token_factory=token_factory, now_fn=now_fn)
        changed = True
    return changed


def board_access_role(project, token):
    token = str(token or "").strip()
    access = project.get("access") if isinstance(project.get("access"), dict) else {}
    if token and token == str(access.get("edit") or ""):
        return "editor"
    if token and token in {str(access.get("view") or ""), str(project.get("shareId") or "")}:
        return "viewer"
    return ""


def public_board_payload(project, source, token, access_role, can_edit, include_access=False):
    public_project = dict(project) if include_access else {key: value for key, value in project.items() if key != "access"}
    public_project.update({
        "shareId": token,
        "source": source,
        "public": True,
        "readOnly": not can_edit,
        "accessRole": access_role,
    })
    return {
        "ok": True,
        "project": public_project,
        "readOnly": not can_edit,
        "accessRole": access_role,
    }


def should_block_site_path(path, *, site_locked=False, has_account=False, has_user_token=False, public_share_id=""):
    if not site_locked:
        return False
    if path == "/api/health" or path.startswith("/admin") or path.startswith("/admin_static/") or path.startswith("/api/admin/"):
        return False
    if path in {"/api/access/session", "/api/access/logout", "/api/realtime"}:
        return False
    if path.startswith("/api/public/") or path.startswith("/api/realtime/"):
        return False
    if has_account:
        return False
    if has_user_token:
        return True
    if public_share_id:
        return False
    if not path.startswith("/api/") and path not in {"/", "/index.html"}:
        return False
    return True


def public_project_permission(found, account=None, token_present=False):
    if token_present and not account:
        return {
            "ok": False,
            "status": 403,
            "error": "session_expired",
            "sessionExpired": True,
            "clearUserCookie": True,
        }
    is_owner = account_owns_workspace(account, found.get("workspaceId"))
    can_edit = bool(found.get("accessRole") == "editor" or is_owner)
    return {
        "ok": True,
        "workspaceId": found.get("workspaceId"),
        "project": found.get("project"),
        "accessRole": found.get("accessRole") or "",
        "canEdit": can_edit,
        "includeAccess": is_owner,
        "isOwner": is_owner,
    }


def share_realtime_permission(found, project_id, account=None, token_present=False, require_edit=False):
    if token_present and not account:
        return {
            "ok": False,
            "status": 403,
            "error": "session_expired",
            "sessionExpired": True,
            "clearUserCookie": True,
        }
    project = found.get("project") or {}
    found_project_id = str(project.get("id") or "").strip()
    requested_project_id = str(project_id or "").strip() or found_project_id
    if not requested_project_id or requested_project_id != found_project_id:
        return {"ok": False, "status": 404, "error": "not_found"}
    is_owner = account_owns_workspace(account, found.get("workspaceId"))
    can_edit = bool(found.get("accessRole") == "editor" or is_owner)
    if require_edit and (not can_edit or project.get("template")):
        return {"ok": False, "status": 403, "error": "forbidden"}
    return {
        "ok": True,
        "workspaceId": found.get("workspaceId"),
        "projectId": requested_project_id,
        "project": project,
        "canEdit": can_edit,
        "accessRole": found.get("accessRole") or "",
        "isOwner": is_owner,
    }


def owner_realtime_permission(project, project_id, workspace_id, require_edit=False):
    if require_edit and project.get("template"):
        return {"ok": False, "status": 403, "error": "forbidden"}
    return {
        "ok": True,
        "workspaceId": workspace_id,
        "projectId": project_id,
        "project": project,
        "canEdit": True,
        "accessRole": "owner",
    }


def account_owns_workspace(account, workspace_id):
    return bool(account and workspace_id and str(account.get("id") or "") == str(workspace_id))
