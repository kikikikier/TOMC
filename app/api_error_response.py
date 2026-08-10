DEFAULT_ERROR_BY_STATUS = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    409: "conflict",
    413: "payload_too_large",
}


def payload_for(status, error=None):
    code = int(status or 500)
    return {"ok": False, "error": str(error or DEFAULT_ERROR_BY_STATUS.get(code) or "request_failed")}
