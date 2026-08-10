(function initProjectAutosaveStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectAutosaveState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectAutosaveStateModule() {
  function normalizeDelay(delayMs) {
    const value = Number(delayMs);
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  }

  function createProjectAutosaveState(options = {}) {
    const setTimer = typeof options.setTimer === "function" ? options.setTimer : (callback, delayMs) => setTimeout(callback, delayMs);
    const clearTimer = typeof options.clearTimer === "function" ? options.clearTimer : (timer) => clearTimeout(timer);
    let timer = null;
    let scheduledDelayMs = 0;

    function read() {
      return {
        pending: Boolean(timer),
        scheduledDelayMs: timer ? scheduledDelayMs : 0,
      };
    }

    function clear() {
      if (timer) clearTimer(timer);
      timer = null;
      scheduledDelayMs = 0;
      return read();
    }

    function schedule(callback, delayMs) {
      clear();
      scheduledDelayMs = normalizeDelay(delayMs);
      timer = setTimer(() => {
        timer = null;
        scheduledDelayMs = 0;
        callback();
      }, scheduledDelayMs);
      return timer;
    }

    function hasPending() {
      return Boolean(timer);
    }

    return {
      read,
      clear,
      schedule,
      hasPending,
    };
  }

  return {
    createProjectAutosaveState,
    normalizeDelay,
  };
});
