(function initConnectorPreviewStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCConnectorPreviewState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createConnectorPreviewStateModule() {
  function normalizeIds(ids) {
    if (!ids) return [];
    const values = Array.isArray(ids) ? ids : [...ids];
    const seen = new Set();
    return values
      .map((id) => String(id || "").trim())
      .filter((id) => {
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      });
  }

  function previewPlan(input = {}) {
    const drag = input.drag || null;
    const dragIds = drag ? normalizeIds(drag.allMovingIds || drag.movingIds) : [];
    const nodeIds = dragIds.length ? dragIds : normalizeIds(input.selectedId ? [input.selectedId] : []);
    return {
      nodeIds,
      dragStarts: drag?.starts || null,
      hasDrag: Boolean(drag),
    };
  }

  function createConnectorPreviewState(options = {}) {
    const requestFrame = typeof options.requestFrame === "function" ? options.requestFrame : (callback) => requestAnimationFrame(callback);
    const cancelFrame = typeof options.cancelFrame === "function" ? options.cancelFrame : (frame) => cancelAnimationFrame(frame);
    let pendingFrame = null;
    let pendingPlan = null;

    function cancel() {
      if (pendingFrame === null) return false;
      cancelFrame(pendingFrame);
      pendingFrame = null;
      pendingPlan = null;
      return true;
    }

    function schedule(input = {}, callback) {
      if (!input.hasScene) return { scheduled: false, reason: "no-scene" };
      if (pendingFrame !== null) return { scheduled: false, reason: "pending" };
      const plan = previewPlan(input);
      const frame = requestFrame(() => {
        const framePlan = pendingPlan;
        pendingFrame = null;
        pendingPlan = null;
        if (typeof callback === "function" && framePlan) callback({ ...framePlan, nodeIds: [...framePlan.nodeIds] });
      });
      pendingFrame = frame;
      pendingPlan = plan;
      return {
        scheduled: true,
        frame,
        nodeIds: [...plan.nodeIds],
        hasDrag: plan.hasDrag,
      };
    }

    function snapshot() {
      return {
        hasPendingFrame: pendingFrame !== null,
        pendingFrame,
        pendingNodeIds: pendingPlan ? [...pendingPlan.nodeIds] : [],
      };
    }

    return {
      schedule,
      cancel,
      snapshot,
    };
  }

  return { createConnectorPreviewState };
});
