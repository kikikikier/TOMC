(function initOverlayRefreshStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCOverlayRefreshState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createOverlayRefreshStateModule() {
  function createOverlayRefreshState(options = {}) {
    const requestFrame = typeof options.requestFrame === "function" ? options.requestFrame : (callback) => requestAnimationFrame(callback);
    const cancelFrame = typeof options.cancelFrame === "function" ? options.cancelFrame : (frame) => cancelAnimationFrame(frame);
    let pendingFrame = null;

    function cancel() {
      if (pendingFrame === null) return false;
      cancelFrame(pendingFrame);
      pendingFrame = null;
      return true;
    }

    function schedule(callback) {
      cancel();
      const frame = requestFrame(() => {
        pendingFrame = null;
        if (typeof callback === "function") callback();
      });
      pendingFrame = frame;
      return { scheduled: true, frame };
    }

    function snapshot() {
      return {
        hasPendingFrame: pendingFrame !== null,
        pendingFrame,
      };
    }

    return {
      schedule,
      cancel,
      snapshot,
    };
  }

  return { createOverlayRefreshState };
});
