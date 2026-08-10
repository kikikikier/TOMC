def plan(result, *, body=True):
    result = dict(result or {})
    status = _status(result.get("status"))
    if result.get("payload") is None:
        return {
            "kind": "api_error",
            "status": status,
            "body": bool(body),
        }
    return {
        "kind": "json",
        "payload": result.get("payload"),
        "status": status,
        "body": bool(body),
        "setAdminCookie": result.get("setAdminCookie"),
        "clearAdminCookie": bool(result.get("clearAdminCookie", False)),
        "setUserCookie": result.get("setUserCookie"),
        "clearUserCookie": bool(result.get("clearUserCookie", False)),
    }


def _status(value):
    try:
        status = int(value or 200)
    except (TypeError, ValueError):
        return 200
    return status if status > 0 else 200
