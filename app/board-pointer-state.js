(function initBoardPointerStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardPointerState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardPointerStateModule() {
  function normalizePoint(point) {
    if (!point) return null;
    const x = Number(point.x);
    const y = Number(point.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  }

  function clonePoint(point) {
    return point ? { x: point.x, y: point.y } : null;
  }

  function fallbackPoint(fallback) {
    return normalizePoint(typeof fallback === "function" ? fallback() : fallback) || { x: 0, y: 0 };
  }

  function createBoardPointerState() {
    let point = null;

    function remember(input) {
      const next = normalizePoint(input);
      if (!next) return { remembered: false, point: clonePoint(point) };
      point = next;
      return { remembered: true, point: clonePoint(point) };
    }

    function presencePointer() {
      return clonePoint(point);
    }

    function clientPointForInsertion(fallback) {
      return clonePoint(point) || fallbackPoint(fallback);
    }

    function clear() {
      const hadPointer = Boolean(point);
      point = null;
      return { hadPointer };
    }

    function snapshot() {
      return {
        hasPointer: Boolean(point),
        point: clonePoint(point),
      };
    }

    return {
      remember,
      presencePointer,
      clientPointForInsertion,
      clear,
      snapshot,
    };
  }

  return { createBoardPointerState };
});
