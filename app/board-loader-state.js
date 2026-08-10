(function initBoardLoaderStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardLoaderState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardLoaderStateModule() {
  function normalizedDelay(value, fallback) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? Math.max(0, numeric) : fallback;
  }

  function createBoardLoaderState(options = {}) {
    const hideDelayMs = normalizedDelay(options.hideDelayMs, 80);
    const collapseDelayMs = normalizedDelay(options.collapseDelayMs, 170);
    const failSafeDelayMs = normalizedDelay(options.failSafeDelayMs, 6500);
    const setTimer = typeof options.setTimer === "function" ? options.setTimer : (callback, delay) => setTimeout(callback, delay);
    const clearTimer = typeof options.clearTimer === "function" ? options.clearTimer : (timer) => clearTimeout(timer);
    let hideTimer = null;
    let collapseTimer = null;
    let failSafeTimer = null;
    let lottieStarting = false;
    let active = false;

    function clearTimerRef(name) {
      if (name === "hide" && hideTimer !== null) {
        clearTimer(hideTimer);
        hideTimer = null;
        return true;
      }
      if (name === "collapse" && collapseTimer !== null) {
        clearTimer(collapseTimer);
        collapseTimer = null;
        return true;
      }
      if (name === "failSafe" && failSafeTimer !== null) {
        clearTimer(failSafeTimer);
        failSafeTimer = null;
        return true;
      }
      return false;
    }

    function clearHideTimers() {
      const clearedHide = clearTimerRef("hide");
      const clearedCollapse = clearTimerRef("collapse");
      return clearedHide || clearedCollapse;
    }

    function clearAllTimers() {
      const clearedHide = clearHideTimers();
      const clearedFailSafe = clearTimerRef("failSafe");
      return clearedHide || clearedFailSafe;
    }

    function show(onFailSafe) {
      clearAllTimers();
      active = true;
      failSafeTimer = setTimer(() => {
        failSafeTimer = null;
        if (typeof onFailSafe === "function") onFailSafe();
      }, failSafeDelayMs);
      return { active: true, hidden: false, failSafeDelayMs };
    }

    function hideSoon(onDeactivate, onHidden) {
      clearAllTimers();
      active = false;
      hideTimer = setTimer(() => {
        hideTimer = null;
        if (typeof onDeactivate === "function") onDeactivate();
        collapseTimer = setTimer(() => {
          collapseTimer = null;
          if (typeof onHidden === "function") onHidden();
        }, collapseDelayMs);
      }, hideDelayMs);
      return { scheduled: true, hideDelayMs, collapseDelayMs };
    }

    function forceHide() {
      clearAllTimers();
      active = false;
      lottieStarting = false;
      return { active: false, hidden: true };
    }

    function shouldHideAfterRender(input = {}) {
      return Boolean(active && !input.loadingProject);
    }

    function beginLottieStart(input = {}) {
      if (!input.hasAnimationElement || !input.hasLibrary || input.hasRunningAnimation || lottieStarting) return false;
      lottieStarting = true;
      return true;
    }

    function finishLottieStart() {
      lottieStarting = false;
    }

    function resetLottieStart() {
      lottieStarting = false;
    }

    function snapshot() {
      return {
        hasHideTimer: hideTimer !== null,
        hasCollapseTimer: collapseTimer !== null,
        hasFailSafeTimer: failSafeTimer !== null,
        active,
        lottieStarting,
        hideDelayMs,
        collapseDelayMs,
        failSafeDelayMs,
      };
    }

    return {
      show,
      hideSoon,
      forceHide,
      shouldHideAfterRender,
      beginLottieStart,
      finishLottieStart,
      resetLottieStart,
      snapshot,
    };
  }

  return { createBoardLoaderState };
});
