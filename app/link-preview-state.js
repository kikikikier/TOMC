(function initLinkPreviewStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCLinkPreviewState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createLinkPreviewStateModule() {
  function clonePreview(value) {
    if (!value || typeof value !== "object") return value;
    return { ...value };
  }

  function normalizeUrl(value) {
    return String(value || "").trim();
  }

  function normalizeCoordinate(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
  }

  function normalizeButton(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : -1;
  }

  function createLinkPreviewState(options = {}) {
    const maxCacheEntries = Math.max(1, Number(options.maxCacheEntries) || 120);
    const pointerMoveThreshold = Math.max(0, Number(options.pointerMoveThreshold) || 5);
    const cache = new Map();
    let dialogRequestId = 0;
    let hoverRequestId = 0;
    let pointerDown = null;

    function cachedPreview(url) {
      const key = normalizeUrl(url);
      if (!key || !cache.has(key)) return null;
      return clonePreview(cache.get(key));
    }

    function rememberPreview(url, data) {
      const key = normalizeUrl(url);
      const entry = clonePreview(data) || { ok: false, url: key };
      if (!key) return entry;
      if (cache.has(key)) cache.delete(key);
      cache.set(key, entry);
      while (cache.size > maxCacheEntries) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
      }
      return clonePreview(entry);
    }

    function beginDialogRequest(url) {
      dialogRequestId += 1;
      return { id: dialogRequestId, url: normalizeUrl(url) };
    }

    function isCurrentDialogRequest(request, currentUrl) {
      return Boolean(
        request &&
          request.id === dialogRequestId &&
          normalizeUrl(currentUrl) === request.url,
      );
    }

    function cancelDialogRequests() {
      dialogRequestId += 1;
    }

    function beginHoverRequest(url) {
      hoverRequestId += 1;
      return { id: hoverRequestId, url: normalizeUrl(url) };
    }

    function isCurrentHoverRequest(request) {
      return Boolean(request && request.id === hoverRequestId);
    }

    function cancelHoverRequests() {
      hoverRequestId += 1;
    }

    function readPointerDown() {
      return pointerDown ? { ...pointerDown } : null;
    }

    function rememberPointerDown(input = {}) {
      if (!input.link) {
        pointerDown = null;
        return { ok: false, pointer: null };
      }
      pointerDown = {
        link: input.link,
        x: normalizeCoordinate(input.clientX),
        y: normalizeCoordinate(input.clientY),
        button: normalizeButton(input.button),
      };
      return { ok: true, pointer: readPointerDown() };
    }

    function pointerMovedBeyond(link, input = {}) {
      if (!pointerDown || pointerDown.link !== link || pointerDown.button !== 0) return false;
      const x = Number(input.clientX);
      const y = Number(input.clientY);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
      return Math.hypot(x - pointerDown.x, y - pointerDown.y) > pointerMoveThreshold;
    }

    function clearPointerDown() {
      const pointer = readPointerDown();
      pointerDown = null;
      return { cleared: Boolean(pointer), pointer };
    }

    function snapshot() {
      return {
        cacheKeys: [...cache.keys()],
        cacheSize: cache.size,
        dialogRequestId,
        hoverRequestId,
        pointerDown: Boolean(pointerDown),
      };
    }

    return {
      cachedPreview,
      rememberPreview,
      beginDialogRequest,
      isCurrentDialogRequest,
      cancelDialogRequests,
      beginHoverRequest,
      isCurrentHoverRequest,
      cancelHoverRequests,
      rememberPointerDown,
      pointerMovedBeyond,
      clearPointerDown,
      snapshot,
    };
  }

  return { createLinkPreviewState };
});
