(function initFormulaReferenceHighlightStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFormulaReferenceHighlightState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createFormulaReferenceHighlightStateModule() {
  function normalizeDelayMs(delayMs) {
    const value = Number(delayMs);
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  }

  function normalizeHoverIndex(index) {
    const value = Number(index);
    return Number.isFinite(value) ? value : null;
  }

  function createFormulaReferenceHighlightState(options = {}) {
    const setTimeoutFn = typeof options.setTimeout === "function" ? options.setTimeout : (callback, delayMs) => setTimeout(callback, delayMs);
    const clearTimeoutFn = typeof options.clearTimeout === "function" ? options.clearTimeout : (timer) => clearTimeout(timer);
    let hoverIndex = null;
    let pulseTimer = null;
    let pulseDelayMs = 0;

    function read() {
      return {
        hoverIndex,
        pulsePending: Boolean(pulseTimer),
        pulseDelayMs: pulseTimer ? pulseDelayMs : 0,
      };
    }

    function setHoverIndex(index) {
      const next = normalizeHoverIndex(index);
      if (hoverIndex === next) return { changed: false, hoverIndex };
      hoverIndex = next;
      return { changed: true, hoverIndex };
    }

    function ensureValid(input = {}) {
      const entries = Array.isArray(input.entries) ? input.entries : [];
      if (input.active && hoverIndex !== null && entries[hoverIndex]) return { changed: false, hoverIndex };
      const changed = hoverIndex !== null;
      hoverIndex = null;
      return { changed, hoverIndex };
    }

    function clearPulse() {
      if (!pulseTimer) return read();
      clearTimeoutFn(pulseTimer);
      pulseTimer = null;
      pulseDelayMs = 0;
      return read();
    }

    function schedulePulseCleanup(callback, delayMs) {
      clearPulse();
      pulseDelayMs = normalizeDelayMs(delayMs);
      let timer = null;
      timer = setTimeoutFn(() => {
        if (pulseTimer !== timer) return;
        pulseTimer = null;
        pulseDelayMs = 0;
        if (typeof callback === "function") callback();
      }, pulseDelayMs);
      pulseTimer = timer;
      return pulseTimer;
    }

    function clearAll() {
      clearPulse();
      hoverIndex = null;
      return read();
    }

    return {
      read,
      setHoverIndex,
      ensureValid,
      schedulePulseCleanup,
      clearPulse,
      clearAll,
    };
  }

  return {
    createFormulaReferenceHighlightState,
    normalizeDelayMs,
    normalizeHoverIndex,
  };
});
