def resolve(account, *, token_present=False):
    workspace_id = str((account or {}).get("id") or "").strip()
    if workspace_id:
        return {
            "ok": True,
            "status": 200,
            "account": dict(account),
            "workspaceId": workspace_id,
            "payload": None,
            "clearUserCookie": False,
        }
    if token_present:
        return _failure("session_expired", session_expired=True, clear_user_cookie=True)
    return _failure("access_required")


def _failure(error, *, session_expired=False, clear_user_cookie=False, redeem=""):
    payload = {"ok": False, "error": error}
    if redeem:
        payload["redeem"] = redeem
    if session_expired:
        payload["sessionExpired"] = True
    return {
        "ok": False,
        "status": 403,
        "account": None,
        "workspaceId": "",
        "payload": payload,
        "clearUserCookie": bool(clear_user_cookie),
    }
