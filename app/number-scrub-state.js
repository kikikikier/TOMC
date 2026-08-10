(function initNumberScrubStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCNumberScrubState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createNumberScrubStateModule() {
  function normalizeNumber(value, fallback) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  }

  function normalizeStep(value) {
    const step = Number(value);
    return Number.isFinite(step) && step > 0 ? step : 1;
  }

  function normalizeBound(value, fallback) {
    if (value === "" || value == null) return fallback;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  }

  function isScrubbableInput(input = {}) {
    return ["number", "range"].includes(input.type) && Boolean(input.inScrubSurface);
  }

  function formatNumericValue(value, step) {
    const stepText = String(step);
    const decimals = stepText.includes(".") ? stepText.split(".")[1].length : 0;
    return decimals ? value.toFixed(decimals) : String(Math.round(value));
  }

  function cloneSession(session) {
    if (!session) return { active: false };
    return {
      active: true,
      startX: session.startX,
      startValue: session.startValue,
      min: session.min,
      max: session.max,
      step: session.step,
      speed: session.speed,
      changed: session.changed,
    };
  }

  function createNumberScrubState() {
    let session = null;

    function start(input = {}) {
      if (!input.altKey || input.button !== 0 || !isScrubbableInput(input.input)) {
        return { started: false, session: cloneSession(session) };
      }
      const inputFacts = input.input || {};
      const step = normalizeStep(inputFacts.step);
      const max = normalizeBound(inputFacts.max, Infinity);
      const min = normalizeBound(inputFacts.min, -Infinity);
      const isOpacity = Number.isFinite(max) && max <= 1;
      const speed = isOpacity || inputFacts.type === "range" ? step / 5 : Math.max(step / 4, 0.25);
      const startValue = normalizeNumber(inputFacts.value, 0);
      session = {
        startX: normalizeNumber(input.clientX, 0),
        startValue,
        min,
        max,
        step,
        speed,
        value: formatNumericValue(startValue, step),
        changed: false,
      };
      return { started: true, session: cloneSession(session) };
    }

    function move(input = {}) {
      if (!session) return { active: false, changed: false, value: "" };
      const dx = normalizeNumber(input.clientX, session.startX) - session.startX;
      const precision = input.shiftKey ? 0.25 : 1;
      const raw = session.startValue + dx * session.speed * precision;
      const clamped = Math.min(session.max, Math.max(session.min, raw));
      const value = formatNumericValue(clamped, session.step);
      if (session.value === value) return { active: true, changed: false, value, session: cloneSession(session) };
      session.value = value;
      session.changed = true;
      return { active: true, changed: true, value, session: cloneSession(session) };
    }

    function end() {
      if (!session) return { wasActive: false, changed: false };
      const changed = session.changed;
      session = null;
      return { wasActive: true, changed };
    }

    function snapshot() {
      return cloneSession(session);
    }

    return {
      start,
      move,
      end,
      snapshot,
      isScrubbableInput,
      formatNumericValue,
    };
  }

  return { createNumberScrubState, isScrubbableInput, formatNumericValue };
});
