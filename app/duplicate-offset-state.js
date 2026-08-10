(function initDuplicateOffsetStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCDuplicateOffsetState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createDuplicateOffsetStateModule() {
  function normalizeOffset(input) {
    if (!input) return null;
    const x = Number(input.x);
    const y = Number(input.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x, y };
  }

  function cloneOffset(offset) {
    return { x: offset.x, y: offset.y };
  }

  function effectiveOffset(offset, defaultOffset) {
    return {
      x: offset.x || defaultOffset.x,
      y: offset.y || defaultOffset.y,
    };
  }

  function createDuplicateOffsetState(options = {}) {
    const defaultOffset = normalizeOffset(options.defaultOffset) || { x: 24, y: 24 };
    let offset = cloneOffset(defaultOffset);

    function duplicateOffset() {
      return effectiveOffset(offset, defaultOffset);
    }

    function dragPasteOffset() {
      return { x: 0, y: 0 };
    }

    function rememberDragDelta(input) {
      const next = normalizeOffset(input);
      if (!next) {
        return {
          remembered: false,
          offset: cloneOffset(offset),
          effectiveOffset: duplicateOffset(),
        };
      }
      offset = next;
      return {
        remembered: true,
        offset: cloneOffset(offset),
        effectiveOffset: duplicateOffset(),
      };
    }

    function snapshot() {
      return {
        offset: cloneOffset(offset),
        effectiveOffset: duplicateOffset(),
      };
    }

    return {
      duplicateOffset,
      dragPasteOffset,
      rememberDragDelta,
      snapshot,
    };
  }

  return { createDuplicateOffsetState };
});
