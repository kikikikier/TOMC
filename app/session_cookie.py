from http.cookies import SimpleCookie


def token_from_cookie_header(cookie_header, cookie_name):
    if not cookie_header or not cookie_name:
        return ""
    cookie = SimpleCookie()
    try:
        cookie.load(cookie_header)
    except Exception:
        return ""
    morsel = cookie.get(cookie_name)
    return morsel.value if morsel else ""


def session_cookie_header(cookie_name, token, expires_at, now_ms, secure=False):
    max_age = max(0, int((int(expires_at or 0) - int(now_ms or 0)) / 1000))
    secure_part = " Secure;" if secure else ""
    return f"{cookie_name}={token}; Path=/; Max-Age={max_age}; HttpOnly;{secure_part} SameSite=Lax"


def clear_cookie_header(cookie_name):
    return f"{cookie_name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"
