(function initEditorialGridStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCEditorialGridState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createEditorialGridStateModule() {
  function normalizeKey(value) {
    return String(value || "");
  }

  function createEditorialGridState(options = {}) {
    const maxPatternCacheEntries = Math.max(1, Number(options.maxPatternCacheEntries) || 160);
    const patternCache = new Map();
    let renderKey = "";

    function cachedPattern(key) {
      const safeKey = normalizeKey(key);
      if (!safeKey || !patternCache.has(safeKey)) return null;
      return patternCache.get(safeKey);
    }

    function pattern(key, createPattern) {
      const safeKey = normalizeKey(key);
      const cached = cachedPattern(safeKey);
      if (cached) return cached;
      const nextPattern = typeof createPattern === "function" ? createPattern(safeKey) : null;
      if (!safeKey || !nextPattern) return nextPattern;
      patternCache.set(safeKey, nextPattern);
      while (patternCache.size > maxPatternCacheEntries) {
        const oldestKey = patternCache.keys().next().value;
        patternCache.delete(oldestKey);
      }
      return nextPattern;
    }

    function shouldRender(key) {
      return normalizeKey(key) !== renderKey;
    }

    function markRendered(key) {
      const nextKey = normalizeKey(key);
      const changed = nextKey !== renderKey;
      renderKey = nextKey;
      return { renderKey, changed };
    }

    function clearRenderKey() {
      const changed = renderKey !== "";
      renderKey = "";
      return { renderKey, changed };
    }

    function snapshot() {
      return {
        patternCacheKeys: [...patternCache.keys()],
        patternCacheSize: patternCache.size,
        renderKey,
      };
    }

    return {
      cachedPattern,
      clearRenderKey,
      markRendered,
      pattern,
      shouldRender,
      snapshot,
    };
  }

  return { createEditorialGridState };
});
