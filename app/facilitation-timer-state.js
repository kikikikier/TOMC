(function initFacilitationTimerStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFacilitationTimerState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createFacilitationTimerStateModule() {
  const MIN_MINUTES = 1;
  const MAX_MINUTES = 180;
  const TICK_DELAY_MS = 250;

  function createFacilitationTimerState(options = {}) {
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const setIntervalAdapter = options.setInterval;
    const clearIntervalAdapter = options.clearInterval;
    if (typeof setIntervalAdapter !== "function" || typeof clearIntervalAdapter !== "function") {
      throw new Error("Facilitation Timer State requires setInterval adapter and clearInterval adapter");
    }

    let endAt = 0;
    let interval = null;
    let completionPending = false;
    let doneNotified = false;
    let pinned = normalizePinned(options.initialPinned);

    function clearActiveInterval() {
      if (interval === null) return false;
      const active = interval;
      interval = null;
      clearIntervalAdapter(active);
      return true;
    }

    function clearCompletion() {
      completionPending = false;
      doneNotified = false;
      return { attention: false };
    }

    function start(minutes, adapters = {}) {
      const safeMinutes = clampMinutes(minutes || 5);
      clearCompletion();
      endAt = now() + Math.round(safeMinutes * 60 * 1000);
      clearActiveInterval();
      interval = setIntervalAdapter(() => {
        if (typeof adapters.onTick === "function") adapters.onTick();
      }, TICK_DELAY_MS);
      return { status: "started", minutes: safeMinutes, endAt, interval, delayMs: TICK_DELAY_MS };
    }

    function stop() {
      endAt = 0;
      clearCompletion();
      clearActiveInterval();
      return { status: "stopped" };
    }

    function completionFeedback(input = {}) {
      return {
        revealPanel: Boolean(input.panelHidden),
        attention: true,
        highlightStop: true,
        playSound: !doneNotified,
      };
    }

    function complete(input = {}) {
      clearActiveInterval();
      endAt = 0;
      completionPending = true;
      const feedback = completionFeedback(input);
      doneNotified = true;
      return { status: "completed", feedback };
    }

    function maybeComplete(input = {}) {
      if (endAt > 0 && remainingSeconds() <= 0) return complete(input);
      return { status: "pending" };
    }

    function remainingSeconds() {
      return Math.ceil((endAt - now()) / 1000);
    }

    function displayPlan(input = {}) {
      const active = endAt > 0;
      const finished = completionPending;
      const remaining = finished
        ? 0
        : active
          ? Math.max(0, remainingSeconds())
          : Math.round(clampMinutes(input.fallbackMinutes || 5) * 60);
      return {
        state: finished ? "finished" : active && remaining > 0 ? "running" : "idle",
        active: active && remaining > 0,
        finished,
        remainingSeconds: remaining,
        label: labelFromSeconds(remaining),
        editable: !active && !finished,
        shouldWriteDisplay: active || finished || !input.editing,
      };
    }

    function rescheduleFromSeconds(seconds) {
      const safeSeconds = clampSeconds(seconds);
      if (endAt > 0) endAt = now() + safeSeconds * 1000;
      return { seconds: safeSeconds, endAt };
    }

    function isRunning() {
      return endAt > 0 && remainingSeconds() > 0;
    }

    function isPinned() {
      return pinned;
    }

    function setPinned(value) {
      const nextPinned = normalizePinned(value);
      const changed = nextPinned !== pinned;
      pinned = nextPinned;
      return { pinned, changed };
    }

    function togglePinned() {
      return setPinned(!pinned);
    }

    function snapshot() {
      return { endAt, interval, completionPending, doneNotified, pinned };
    }

    return {
      clearCompletion,
      complete,
      displayPlan,
      isPinned,
      isRunning,
      maybeComplete,
      rescheduleFromSeconds,
      setPinned,
      snapshot,
      start,
      stop,
      togglePinned,
    };
  }

  function normalizePinned(value) {
    return value === true || value === "true" || value === 1 || value === "1";
  }

  function clampMinutes(value) {
    const minutes = Number(value);
    if (!Number.isFinite(minutes)) return 5;
    return Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, minutes));
  }

  function clampSeconds(value) {
    const seconds = Number(value);
    if (!Number.isFinite(seconds)) return MIN_MINUTES * 60;
    return Math.max(MIN_MINUTES * 60, Math.min(MAX_MINUTES * 60, Math.round(seconds)));
  }

  function secondsFromText(value) {
    const raw = String(value || "").trim().replace(",", ".");
    if (!raw) return null;
    const pair = raw.match(/^(\d{1,3})\s*[:.]\s*(\d{1,2})$/);
    if (pair) {
      const minutes = Number(pair[1]);
      const seconds = Number(pair[2]);
      if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds >= 60) return null;
      return clampSeconds(minutes * 60 + seconds);
    }
    const numeric = Number(raw);
    if (!Number.isFinite(numeric)) return null;
    return clampSeconds(numeric > MAX_MINUTES ? numeric : numeric * 60);
  }

  function labelFromSeconds(totalSeconds) {
    const safeSeconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return {
    clampMinutes,
    createFacilitationTimerState,
    labelFromSeconds,
    secondsFromText,
  };
});
