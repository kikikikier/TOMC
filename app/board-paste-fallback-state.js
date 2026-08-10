(function initBoardPasteFallbackStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardPasteFallbackState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardPasteFallbackStateModule() {
  function createBoardPasteFallbackState(options = {}) {
    const requestedDelayMs = Number(options.delayMs);
    const delayMs = Number.isFinite(requestedDelayMs) ? Math.max(0, requestedDelayMs) : 120;
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const setTimer = typeof options.setTimer === "function" ? options.setTimer : (callback, delay) => setTimeout(callback, delay);
    const clearTimer = typeof options.clearTimer === "function" ? options.clearTimer : (timer) => clearTimeout(timer);
    let pendingTimer = null;
    let lastHandledAt = 0;
    let lastScheduledAt = 0;

    function cancel() {
      if (pendingTimer === null) return false;
      clearTimer(pendingTimer);
      pendingTimer = null;
      return true;
    }

    function schedule(onFallback) {
      const startedAt = Number(now()) || 0;
      cancel();
      lastScheduledAt = startedAt;
      pendingTimer = setTimer(() => {
        pendingTimer = null;
        if (lastHandledAt >= startedAt) return false;
        if (typeof onFallback === "function") onFallback();
        return true;
      }, delayMs);
      return { scheduled: true, startedAt, delayMs };
    }

    function markHandled() {
      lastHandledAt = Number(now()) || 0;
      cancel();
      return lastHandledAt;
    }

    function snapshot() {
      return {
        hasPendingTimer: pendingTimer !== null,
        lastHandledAt,
        lastScheduledAt,
        delayMs,
      };
    }

    return {
      schedule,
      markHandled,
      cancel,
      snapshot,
    };
  }

  return { createBoardPasteFallbackState };
});
