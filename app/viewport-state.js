(function initViewportStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCViewportState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createViewportStateModule() {
  function numberOr(value, fallback) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  }

  function positiveOr(value, fallback) {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : fallback;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function normalizeView(input = {}, fallback = { x: 0, y: 0, scale: 1 }) {
    const fallbackScale = positiveOr(fallback.scale, 1);
    return {
      x: numberOr(input.x, numberOr(fallback.x, 0)),
      y: numberOr(input.y, numberOr(fallback.y, 0)),
      scale: positiveOr(input.scale, fallbackScale),
    };
  }

  function createViewportState(options = {}) {
    const minScale = positiveOr(options.minScale, 0.18);
    const maxScale = Math.max(minScale, positiveOr(options.maxScale, 3));
    const fitMaxScale = positiveOr(options.fitMaxScale, 1.15);
    const pdfPageWheelCooldownMs = Math.max(0, numberOr(options.pdfPageWheelCooldownMs, 180));
    const pdfPageWheelMinDeltaPx = Math.max(0, numberOr(options.pdfPageWheelMinDeltaPx, 2));
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    let view = normalizeView(options.initialView);
    let lastWheelEventAt = 0;
    let lastWheelIntent = "zoom";
    let lastPdfPageWheelAt = 0;

    function current() {
      return { ...view };
    }

    function setView(nextView = {}) {
      view = normalizeView(nextView, view);
      return current();
    }

    function fitToBounds(input = {}) {
      const viewportWidth = Math.max(1, numberOr(input.viewportWidth, 1));
      const viewportHeight = Math.max(1, numberOr(input.viewportHeight, 1));
      const bounds = input.bounds || {};
      const width = Math.max(1, numberOr(bounds.width, 1));
      const height = Math.max(1, numberOr(bounds.height, 1));
      const scale = Math.min(fitMaxScale, viewportWidth / width, viewportHeight / height);
      return setView({
        scale,
        x: viewportWidth / 2 - (numberOr(bounds.x, 0) + width / 2) * scale,
        y: viewportHeight / 2 - (numberOr(bounds.y, 0) + height / 2) * scale,
      });
    }

    function zoomAtClient(input = {}) {
      const viewportLeft = numberOr(input.viewportLeft, 0);
      const viewportTop = numberOr(input.viewportTop, 0);
      const mouseX = numberOr(input.clientX, viewportLeft) - viewportLeft;
      const mouseY = numberOr(input.clientY, viewportTop) - viewportTop;
      const beforeX = (mouseX - view.x) / view.scale;
      const beforeY = (mouseY - view.y) / view.scale;
      const nextScale = clamp(view.scale * positiveOr(input.factor, 1), minScale, maxScale);
      return setView({
        scale: nextScale,
        x: mouseX - beforeX * nextScale,
        y: mouseY - beforeY * nextScale,
      });
    }

    function panBy(delta = {}) {
      return setView({
        ...view,
        x: view.x + numberOr(delta.x, 0),
        y: view.y + numberOr(delta.y, 0),
      });
    }

    function wheelMemory() {
      return {
        lastIntent: lastWheelIntent,
        lastEventAgeMs: Math.max(0, numberOr(now(), 0) - lastWheelEventAt),
      };
    }

    function recordWheelIntent(intent) {
      lastWheelEventAt = numberOr(now(), 0);
      lastWheelIntent = intent === "pan" ? "pan" : "zoom";
      return wheelMemory();
    }

    function pdfPageWheelAction(input = {}) {
      const currentTime = numberOr(now(), 0);
      if (currentTime - lastPdfPageWheelAt < pdfPageWheelCooldownMs) return { action: "cooldown" };
      const deltaX = numberOr(input.deltaX, 0);
      const deltaY = numberOr(input.deltaY, 0);
      if (Math.abs(deltaY) < pdfPageWheelMinDeltaPx && Math.abs(deltaX) < pdfPageWheelMinDeltaPx) return { action: "ignore" };
      lastPdfPageWheelAt = currentTime;
      return { action: deltaY >= 0 ? "next" : "previous" };
    }

    function snapshot() {
      return {
        view: current(),
        minScale,
        maxScale,
        fitMaxScale,
        lastWheelEventAt,
        lastWheelIntent,
        lastPdfPageWheelAt,
        pdfPageWheelCooldownMs,
        pdfPageWheelMinDeltaPx,
      };
    }

    return {
      current,
      setView,
      fitToBounds,
      zoomAtClient,
      panBy,
      wheelMemory,
      recordWheelIntent,
      pdfPageWheelAction,
      snapshot,
    };
  }

  return { createViewportState };
});
