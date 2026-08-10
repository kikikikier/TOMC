(function initInkBrushStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCInkBrushState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createInkBrushStateModule() {
  function finiteNumber(value, fallback = 0) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  }

  function normalizeWidth(value, minWidth, maxWidth, fallback) {
    const numeric = finiteNumber(value, fallback);
    return Math.max(minWidth, Math.min(maxWidth, numeric));
  }

  function normalizeColor(value) {
    const raw = String(value || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toLowerCase();
    return null;
  }

  function cloneSession(session) {
    if (!session || typeof session !== "object") return null;
    return { ...session };
  }

  function createInkBrushState(options = {}) {
    const minWidth = Math.max(0.1, finiteNumber(options.minWidth, 1));
    const maxWidth = Math.max(minWidth, finiteNumber(options.maxWidth, 32));
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const draftMinIntervalMs = Math.max(0, finiteNumber(options.draftMinIntervalMs, 70));
    let width = normalizeWidth(options.initialWidth, minWidth, maxWidth, 5);
    let color = normalizeColor(options.initialColor) || "#1f2937";
    let brushSizeDrag = null;
    let lastDraftSentAt = 0;

    function widthValue() {
      return width;
    }

    function colorValue() {
      return color;
    }

    function readBrushSizeDrag() {
      return cloneSession(brushSizeDrag);
    }

    function hasBrushSizeDrag() {
      return Boolean(brushSizeDrag);
    }

    function setWidth(value) {
      const previousWidth = width;
      width = normalizeWidth(value, minWidth, maxWidth, previousWidth);
      return {
        action: "updated",
        width,
        previousWidth,
        changed: previousWidth !== width,
      };
    }

    function setColor(value) {
      const normalized = normalizeColor(value);
      if (!normalized) return { action: "skip", reason: "invalid-color", color };
      const previousColor = color;
      color = normalized;
      return {
        action: "updated",
        color,
        previousColor,
        changed: previousColor !== color,
      };
    }

    function startBrushSizeDrag(session = {}) {
      const previousSession = cloneSession(brushSizeDrag);
      brushSizeDrag = cloneSession(session) || {};
      return {
        action: "started",
        session: cloneSession(brushSizeDrag),
        previousSession,
      };
    }

    function updateBrushSizeDrag(update = {}) {
      const widthUpdate = setWidth(update.width);
      brushSizeDrag = cloneSession(update.session) || brushSizeDrag;
      return {
        action: "updated",
        width: widthUpdate.width,
        previousWidth: widthUpdate.previousWidth,
        changed: widthUpdate.changed,
        session: cloneSession(brushSizeDrag),
      };
    }

    function endBrushSizeDrag() {
      if (!brushSizeDrag) return { action: "skip", reason: "missing-session" };
      const session = cloneSession(brushSizeDrag);
      brushSizeDrag = null;
      return {
        action: "ended",
        session,
      };
    }

    function planDraftPresence(input = {}) {
      const draft = input.draft || null;
      if (!draft) {
        lastDraftSentAt = 0;
        return {
          action: "send-null",
          force: true,
          draft: null,
          lastDraftSentAt,
        };
      }
      const referenceNow = finiteNumber(input.now, now());
      const elapsedMs = lastDraftSentAt ? referenceNow - lastDraftSentAt : Infinity;
      if (!input.force && lastDraftSentAt && elapsedMs < draftMinIntervalMs) {
        return {
          action: "skip",
          reason: "throttled",
          elapsedMs,
          lastDraftSentAt,
        };
      }
      lastDraftSentAt = referenceNow;
      return {
        action: "send-draft",
        force: Boolean(input.force),
        draft,
        lastDraftSentAt,
      };
    }

    function snapshot() {
      return {
        width,
        color,
        brushSizeDrag: cloneSession(brushSizeDrag),
        lastDraftSentAt,
      };
    }

    return {
      brushSizeDrag: readBrushSizeDrag,
      color: colorValue,
      endBrushSizeDrag,
      hasBrushSizeDrag,
      planDraftPresence,
      setColor,
      setWidth,
      snapshot,
      startBrushSizeDrag,
      updateBrushSizeDrag,
      width: widthValue,
    };
  }

  return {
    createInkBrushState,
  };
});
