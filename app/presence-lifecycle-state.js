(function initPresenceLifecycleStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPresenceLifecycleState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPresenceLifecycleStateModule() {
  function normalizeIntervalMs(intervalMs) {
    const value = Number(intervalMs);
    return Number.isFinite(value) && value > 0 ? Math.max(1, Math.round(value)) : 1;
  }

  function normalizeDelayMs(delayMs) {
    const value = Number(delayMs);
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  }

  function createPresenceLifecycleState(options = {}) {
    const setIntervalFn = typeof options.setInterval === "function" ? options.setInterval : (callback, intervalMs) => setInterval(callback, intervalMs);
    const clearIntervalFn = typeof options.clearInterval === "function" ? options.clearInterval : (timer) => clearInterval(timer);
    const setTimeoutFn = typeof options.setTimeout === "function" ? options.setTimeout : (callback, delayMs) => setTimeout(callback, delayMs);
    const clearTimeoutFn = typeof options.clearTimeout === "function" ? options.clearTimeout : (timer) => clearTimeout(timer);
    let heartbeatTimer = null;
    let heartbeatIntervalMs = 0;
    let warmupTimers = [];
    let cursorTimer = null;
    let cursorDelayMs = 0;

    function read() {
      return {
        heartbeatRunning: Boolean(heartbeatTimer),
        heartbeatIntervalMs: heartbeatTimer ? heartbeatIntervalMs : 0,
        warmupPendingCount: warmupTimers.length,
        cursorPending: Boolean(cursorTimer),
        cursorDelayMs: cursorTimer ? cursorDelayMs : 0,
      };
    }

    function stopHeartbeat() {
      if (!heartbeatTimer) return read();
      clearIntervalFn(heartbeatTimer);
      heartbeatTimer = null;
      heartbeatIntervalMs = 0;
      return read();
    }

    function startHeartbeat(callback, intervalMs) {
      stopHeartbeat();
      heartbeatIntervalMs = normalizeIntervalMs(intervalMs);
      heartbeatTimer = setIntervalFn(callback, heartbeatIntervalMs);
      return heartbeatTimer;
    }

    function clearWarmup() {
      warmupTimers.forEach((timer) => clearTimeoutFn(timer));
      warmupTimers = [];
      return read();
    }

    function scheduleWarmup(callback, delays = []) {
      clearWarmup();
      if (typeof callback === "function") callback();
      warmupTimers = delays.map((delay) => {
        let timer = null;
        timer = setTimeoutFn(() => {
          if (!warmupTimers.includes(timer)) return;
          warmupTimers = warmupTimers.filter((item) => item !== timer);
          callback();
        }, normalizeDelayMs(delay));
        return timer;
      });
      return warmupTimers.slice();
    }

    function clearCursor() {
      if (!cursorTimer) return read();
      clearTimeoutFn(cursorTimer);
      cursorTimer = null;
      cursorDelayMs = 0;
      return read();
    }

    function scheduleCursor(callback, delayMs) {
      if (cursorTimer) return cursorTimer;
      cursorDelayMs = normalizeDelayMs(delayMs);
      let timer = null;
      timer = setTimeoutFn(() => {
        if (cursorTimer !== timer) return;
        cursorTimer = null;
        cursorDelayMs = 0;
        callback();
      }, cursorDelayMs);
      cursorTimer = timer;
      return cursorTimer;
    }

    function stopAll() {
      stopHeartbeat();
      clearWarmup();
      clearCursor();
      return read();
    }

    return {
      read,
      startHeartbeat,
      stopHeartbeat,
      clearWarmup,
      scheduleWarmup,
      scheduleCursor,
      clearCursor,
      stopAll,
    };
  }

  return {
    createPresenceLifecycleState,
    normalizeDelayMs,
    normalizeIntervalMs,
  };
});
