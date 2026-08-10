from html import unescape
from html.parser import HTMLParser
from urllib.error import URLError
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen
import ipaddress
import json
import re
import socket
import time


DEFAULT_TTL_MS = 1000 * 60 * 30
DEFAULT_MAX_BYTES = 1024 * 1024
DEFAULT_MAX_CACHE_ENTRIES = 256


class LinkPreviewParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.links = []
        self.images = []
        self.title_parts = []
        self.json_ld_parts = []
        self._in_title = False
        self._in_json_ld = False

    def handle_starttag(self, tag, attrs):
        attrs = {str(key).lower(): value for key, value in attrs}
        if tag == "title":
            self._in_title = True
            return
        if tag == "script":
            script_type = (attrs.get("type") or "").lower()
            self._in_json_ld = "ld+json" in script_type
            return
        if tag == "meta":
            key = (attrs.get("property") or attrs.get("name") or attrs.get("itemprop") or "").strip().lower()
            content = (attrs.get("content") or "").strip()
            if key and content and key not in self.meta:
                self.meta[key] = unescape(content)
            return
        if tag == "link":
            rel = (attrs.get("rel") or "").lower()
            link_type = (attrs.get("type") or "").lower()
            href = (attrs.get("href") or "").strip()
            if href:
                self.links.append({"rel": rel, "type": link_type, "href": href})
            return
        if tag == "img":
            src = first_image_candidate(attrs)
            if src:
                self.images.append(src)

    def handle_data(self, data):
        if self._in_title and data:
            self.title_parts.append(data)
        if self._in_json_ld and data:
            self.json_ld_parts.append(data)

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "script":
            self._in_json_ld = False

    @property
    def title(self):
        return re.sub(r"\s+", " ", "".join(self.title_parts)).strip()

    @property
    def json_ld(self):
        return "\n".join(self.json_ld_parts)


def first_image_candidate(attrs):
    for key in ("src", "data-src", "data-original", "data-lazy-src"):
        value = (attrs.get(key) or "").strip()
        if value:
            return value
    srcset = (attrs.get("srcset") or "").strip()
    if srcset:
        return srcset.split(",", 1)[0].strip().split(" ", 1)[0].strip()
    return ""


def safe_external_url(value, resolver=None):
    raw = str(value or "").strip()
    if not raw:
        return ""
    try:
        parsed = urlparse(raw)
    except ValueError:
        return ""
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        return ""
    host = parsed.hostname.strip()
    resolver = resolver or socket.getaddrinfo
    try:
        addresses = resolver(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror:
        return ""
    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_unspecified:
            return ""
    return raw


def fetch_url_text(url, timeout=5, max_bytes=DEFAULT_MAX_BYTES):
    safe_url = safe_external_url(url)
    if not safe_url:
        return "", "", ""
    request = Request(
        safe_url,
        headers={
            "User-Agent": "TOMC-SelfHost/0.1",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
        },
    )
    with urlopen(request, timeout=timeout) as response:
        content_type = response.headers.get("content-type", "")
        final_url = response.geturl() or safe_url
        payload = response.read(max_bytes + 1)
    if len(payload) > max_bytes:
        payload = payload[:max_bytes]
    charset_match = re.search(r"charset=([\w.-]+)", content_type, re.I)
    charset = charset_match.group(1) if charset_match else "utf-8"
    try:
        return payload.decode(charset, errors="replace"), content_type, final_url
    except LookupError:
        return payload.decode("utf-8", errors="replace"), content_type, final_url


def absolute_preview_url(base_url, value):
    value = str(value or "").strip()
    if not value:
        return ""
    if value.startswith("//"):
        base = urlparse(base_url)
        return f"{base.scheme}:{value}"
    return urljoin(base_url, value)


def compact_text(value, limit=180):
    text = re.sub(r"\s+", " ", unescape(str(value or ""))).strip()
    return text[: limit - 3].rstrip() + "..." if len(text) > limit else text


def bounded_cache_entries(value):
    try:
        return max(1, int(value or 1))
    except (TypeError, ValueError):
        return DEFAULT_MAX_CACHE_ENTRIES


def remember_preview(cache, safe_url, now, data, max_cache_entries=DEFAULT_MAX_CACHE_ENTRIES):
    cache.pop(safe_url, None)
    cache[safe_url] = {"createdAt": now, "data": data}
    max_entries = bounded_cache_entries(max_cache_entries)
    while len(cache) > max_entries:
        oldest_key = next(iter(cache))
        cache.pop(oldest_key, None)


def first_schema_value(value):
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        for item in value:
            found = first_schema_value(item)
            if found:
                return found
    if isinstance(value, dict):
        for key in ("url", "contentUrl", "@id", "name"):
            found = first_schema_value(value.get(key))
            if found:
                return found
    return ""


def schema_preview_data(parser, final_url):
    raw = parser.json_ld
    if not raw:
        return {}
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return {}
    candidates = data if isinstance(data, list) else [data]
    expanded = []
    for item in candidates:
        if isinstance(item, dict) and isinstance(item.get("@graph"), list):
            expanded.extend(item.get("@graph"))
        else:
            expanded.append(item)
    chosen = next(
        (
            item
            for item in expanded
            if isinstance(item, dict) and (item.get("headline") or item.get("name") or item.get("title") or item.get("image"))
        ),
        {},
    )
    if not isinstance(chosen, dict):
        return {}
    publisher = chosen.get("publisher") or chosen.get("author") or {}
    return {
        "title": compact_text(chosen.get("headline") or chosen.get("name") or chosen.get("title"), 120),
        "description": compact_text(chosen.get("description"), 220),
        "image": absolute_preview_url(final_url, first_schema_value(chosen.get("image"))),
        "provider": compact_text(first_schema_value(publisher), 80),
    }


def parser_preview_data(parser, final_url):
    meta = parser.meta
    schema = schema_preview_data(parser, final_url)
    title = (
        meta.get("og:title")
        or meta.get("twitter:title")
        or meta.get("title")
        or schema.get("title")
        or parser.title
        or urlparse(final_url).hostname
        or final_url
    )
    description = (
        meta.get("og:description")
        or meta.get("twitter:description")
        or meta.get("description")
        or schema.get("description")
        or ""
    )
    image = (
        meta.get("og:image:secure_url")
        or meta.get("og:image:url")
        or meta.get("og:image")
        or meta.get("twitter:image:src")
        or meta.get("twitter:image")
        or schema.get("image")
        or ""
    )
    if not image:
        image = next((item for item in parser.images if not item.startswith("data:")), "")
    site_name = meta.get("og:site_name") or schema.get("provider") or urlparse(final_url).hostname or ""
    return {
        "title": compact_text(title, 120),
        "description": compact_text(description, 220),
        "image": absolute_preview_url(final_url, image),
        "provider": compact_text(site_name, 80),
        "url": final_url,
    }


def oembed_preview_data(parser, final_url, fetcher=None):
    oembed_link = next(
        (
            item["href"]
            for item in parser.links
            if "alternate" in item.get("rel", "") and "json+oembed" in item.get("type", "")
        ),
        "",
    )
    if not oembed_link:
        return {}
    oembed_url = absolute_preview_url(final_url, oembed_link)
    try:
        if fetcher:
            raw, content_type, _ = fetcher(oembed_url)
        else:
            raw, content_type, _ = fetch_url_text(oembed_url, timeout=4)
    except Exception:
        return {}
    if "json" not in content_type.lower() and not raw.lstrip().startswith("{"):
        return {}
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return {}
    return {
        "title": compact_text(data.get("title"), 120),
        "description": compact_text(data.get("author_name") or data.get("provider_name"), 220),
        "image": absolute_preview_url(final_url, data.get("thumbnail_url") or ""),
        "provider": compact_text(data.get("provider_name"), 80),
        "url": final_url,
        "embedType": data.get("type") or "",
    }


def link_preview_for_url(
    url,
    *,
    cache=None,
    now_fn=None,
    ttl_ms=DEFAULT_TTL_MS,
    max_bytes=DEFAULT_MAX_BYTES,
    max_cache_entries=DEFAULT_MAX_CACHE_ENTRIES,
    fetcher=None,
    safe_url_fn=None,
):
    safe_url_fn = safe_url_fn or safe_external_url
    safe_url = safe_url_fn(url)
    if not safe_url:
        return {"ok": False, "error": "Unsupported or unsafe URL"}
    cache = cache if cache is not None else {}
    now_fn = now_fn or (lambda: int(time.time() * 1000))
    now = now_fn()
    cached = cache.get(safe_url)
    if cached and now - int(cached.get("createdAt") or 0) < ttl_ms:
        return cached["data"]
    fetcher = fetcher or (lambda target_url: fetch_url_text(target_url, max_bytes=max_bytes))
    try:
        raw, content_type, final_url = fetcher(safe_url)
    except (URLError, TimeoutError, OSError, ValueError) as exc:
        data = {"ok": False, "error": compact_text(str(exc), 160), "url": safe_url}
        remember_preview(cache, safe_url, now, data, max_cache_entries=max_cache_entries)
        return data
    if "html" not in content_type.lower() and "<html" not in raw[:500].lower():
        data = {"ok": True, "url": final_url, "title": urlparse(final_url).hostname or final_url, "description": "", "image": "", "provider": ""}
        remember_preview(cache, safe_url, now, data, max_cache_entries=max_cache_entries)
        return data
    parser = LinkPreviewParser()
    try:
        parser.feed(raw)
    except Exception:
        pass
    base = parser_preview_data(parser, final_url)
    embed = oembed_preview_data(parser, final_url, fetcher=fetcher)
    data = {
        "ok": True,
        **base,
        **{key: value for key, value in embed.items() if value},
    }
    remember_preview(cache, safe_url, now, data, max_cache_entries=max_cache_entries)
    return data
