(function initDroppedAssetStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCDroppedAssetState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createDroppedAssetStateModule() {
  function normalizeName(value) {
    return String(value || "").trim();
  }

  function normalizeMaxEntries(value) {
    if (value === undefined || value === null) return Number.POSITIVE_INFINITY;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : Number.POSITIVE_INFINITY;
  }

  function normalizeEntry(name, src, type) {
    return {
      name: normalizeName(name),
      src: String(src || ""),
      type: String(type || ""),
    };
  }

  function createDroppedAssetState(options = {}) {
    const maxEntries = normalizeMaxEntries(options.maxEntries);
    const assets = new Map();

    function evictOverflow() {
      while (assets.size > maxEntries) {
        const oldestName = assets.keys().next().value;
        assets.delete(oldestName);
      }
    }

    function remember(name, src, type = "") {
      const entry = normalizeEntry(name, src, type);
      if (!entry.name) return entry;
      assets.delete(entry.name);
      assets.set(entry.name, entry);
      evictOverflow();
      return { ...entry };
    }

    function resolve(name, fallbackSrc = "") {
      const safeName = normalizeName(name);
      if (!safeName || !assets.has(safeName)) return { src: String(fallbackSrc || ""), type: "" };
      const entry = assets.get(safeName);
      assets.delete(safeName);
      assets.set(safeName, entry);
      return {
        src: entry.src || String(fallbackSrc || ""),
        type: entry.type || "",
      };
    }

    function clear() {
      const cleared = assets.size;
      assets.clear();
      return { size: assets.size, cleared };
    }

    function snapshot() {
      return {
        names: [...assets.keys()],
        size: assets.size,
        maxEntries,
      };
    }

    return {
      clear,
      remember,
      resolve,
      snapshot,
    };
  }

  return { createDroppedAssetState };
});
