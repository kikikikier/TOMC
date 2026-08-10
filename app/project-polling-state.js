(function initProjectPollingStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectPollingState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectPollingStateModule() {
  function normalizeIntervalMs(intervalMs) {
    const value = Number(intervalMs);
    return Number.isFinite(value) && value > 0 ? Math.max(1, Math.round(value)) : 1;
  }

  function createProjectPollingState(options = {}) {
    const setIntervalFn = typeof options.setInterval === "function" ? options.setInterval : (callback, intervalMs) => setInterval(callback, intervalMs);
    const clearIntervalFn = typeof options.clearInterval === "function" ? options.clearInterval : (timer) => clearInterval(timer);
    let timer = null;
    let intervalMs = 0;

    function read() {
      return {
        running: Boolean(timer),
        intervalMs: timer ? intervalMs : 0,
      };
    }

    function start(callback, nextIntervalMs) {
      if (timer) return timer;
      intervalMs = normalizeIntervalMs(nextIntervalMs);
      timer = setIntervalFn(callback, intervalMs);
      return timer;
    }

    function stop() {
      if (!timer) return read();
      clearIntervalFn(timer);
      timer = null;
      intervalMs = 0;
      return read();
    }

    function isRunning() {
      return Boolean(timer);
    }

    return {
      read,
      start,
      stop,
      isRunning,
    };
  }

  return {
    createProjectPollingState,
    normalizeIntervalMs,
  };
});
