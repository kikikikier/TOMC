from urllib.parse import urlparse


def begin_request(target, method, raw_path, now_fn):
    parsed = urlparse(raw_path)
    target.tomc_request_started_at = now_fn()
    target.tomc_request_path = parsed.path
    target.tomc_request_method = str(method or "").upper()
    return parsed
