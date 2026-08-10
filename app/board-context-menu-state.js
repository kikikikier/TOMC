(function initBoardContextMenuStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardContextMenuState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardContextMenuStateModule() {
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

  function cloneTarget(target) {
    if (!target) return null;
    const clientPoint = clonePoint(target.clientPoint);
    const worldPoint = clonePoint(target.worldPoint);
    return {
      ...target,
      clientPoint,
      worldPoint,
      clientX: clientPoint?.x,
      clientY: clientPoint?.y,
    };
  }

  function snapshotFromTarget(target) {
    if (!target) {
      return { hasTarget: false, kind: "", hasNode: false, hasCell: false, clientPoint: null, worldPoint: null };
    }
    return {
      hasTarget: true,
      kind: String(target.kind || ""),
      hasNode: Boolean(target.node),
      hasCell: Boolean(target.cell),
      clientPoint: clonePoint(target.clientPoint),
      worldPoint: clonePoint(target.worldPoint),
    };
  }

  function createBoardContextMenuState() {
    let target = null;

    function open(input = {}) {
      const clientPoint = normalizePoint(input.clientPoint);
      const worldPoint = normalizePoint(input.worldPoint);
      if (!clientPoint || !worldPoint) {
        target = null;
        return snapshot();
      }
      target = cloneTarget({
        ...(input.target || {}),
        clientPoint,
        worldPoint,
      });
      return snapshot();
    }

    function read() {
      return cloneTarget(target);
    }

    function close() {
      const hadTarget = Boolean(target);
      target = null;
      return { hadTarget };
    }

    function snapshot() {
      return snapshotFromTarget(target);
    }

    return {
      open,
      read,
      close,
      snapshot,
    };
  }

  return { createBoardContextMenuState };
});
