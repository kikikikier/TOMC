(function initFormulaLinkStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFormulaLinkState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createFormulaLinkStateModule() {
  function createFormulaLinkState(options = {}) {
    const requestFrame = options.requestFrame;
    const cancelFrame = typeof options.cancelFrame === "function" ? options.cancelFrame : null;
    if (typeof requestFrame !== "function") {
      throw new Error("Formula Link State requires a requestFrame adapter");
    }

    let visible = options.visible !== false;
    let filter = visible ? options.filter || null : null;
    let refreshFrame = null;

    function snapshot() {
      return { visible, filter, refreshPending: refreshFrame !== null };
    }

    function setVisibility(nextVisible, nextFilter = filter) {
      visible = Boolean(nextVisible);
      filter = visible ? nextFilter || null : null;
      return snapshot();
    }

    function toggle(nextFilter = null) {
      return setVisibility(!visible, nextFilter);
    }

    function scheduleRefresh(callback, options = {}) {
      if (!visible && !options.allowHidden) return { scheduled: false, frame: null, skippedHidden: true };
      if (refreshFrame !== null) return { scheduled: false, frame: refreshFrame };
      refreshFrame = requestFrame(() => {
        refreshFrame = null;
        if (typeof callback === "function") callback(snapshot());
      });
      return { scheduled: true, frame: refreshFrame };
    }

    function cancelRefresh() {
      if (refreshFrame === null) return { canceled: false, frame: null };
      const frame = refreshFrame;
      refreshFrame = null;
      if (cancelFrame) cancelFrame(frame);
      return { canceled: true, frame };
    }

    return {
      snapshot,
      setVisibility,
      toggle,
      scheduleRefresh,
      cancelRefresh,
    };
  }

  return { createFormulaLinkState };
});
