(function initConnectorRouteCacheStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCConnectorRouteCacheState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createConnectorRouteCacheStateModule() {
  function normalizeKey(value) {
    return String(value || "");
  }

  function normalizeMaxEntries(value) {
    const number = Number(value);
    return Math.max(1, Number.isFinite(number) && number > 0 ? Math.floor(number) : 1200);
  }

  function createConnectorRouteCacheState(options = {}) {
    const maxEntries = normalizeMaxEntries(options.maxEntries);
    const cache = new Map();

    function cachedRoute(key) {
      const safeKey = normalizeKey(key);
      if (!safeKey || !cache.has(safeKey)) return null;
      const cached = cache.get(safeKey);
      cache.delete(safeKey);
      cache.set(safeKey, cached);
      return cached;
    }

    function remember(key, route) {
      const safeKey = normalizeKey(key);
      if (!safeKey || !route) return route;
      cache.set(safeKey, route);
      while (cache.size > maxEntries) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
      }
      return route;
    }

    function route(key, createRoute) {
      const cached = cachedRoute(key);
      if (cached) return cached;
      const nextRoute = typeof createRoute === "function" ? createRoute(normalizeKey(key)) : null;
      return remember(key, nextRoute);
    }

    function clear() {
      const cleared = cache.size;
      cache.clear();
      return { size: cache.size, cleared };
    }

    function snapshot() {
      return {
        keys: [...cache.keys()],
        size: cache.size,
        maxEntries,
      };
    }

    return {
      cachedRoute,
      clear,
      remember,
      route,
      snapshot,
    };
  }

  return { createConnectorRouteCacheState };
});
