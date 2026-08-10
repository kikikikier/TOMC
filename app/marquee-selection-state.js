(function initMarqueeSelectionState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function copyPoint(point = {}) {
    return {
      x: Number(point.x) || 0,
      y: Number(point.y) || 0,
    };
  }

  function createMarqueeSelectionState(adapters = {}) {
    const startSession = adapters.startSession || ((point) => ({ start: copyPoint(point), current: copyPoint(point) }));
    const updateSession = adapters.updateSession || ((session, point) => ({ ...session, current: copyPoint(point) }));
    const previewSpec = adapters.previewSpec || (() => null);
    const finishSession = adapters.finishSession || (() => ({ cancelled: true, selectedIds: [] }));
    let session = null;
    let pointerId = null;

    function snapshot() {
      return {
        active: Boolean(session),
        pointerId,
        hasSession: Boolean(session),
      };
    }

    function start(point, options = {}) {
      session = startSession(copyPoint(point));
      pointerId = normalizePointerId(options.pointerId);
      return { session, snapshot: snapshot() };
    }

    function update(point) {
      if (!session) return { updated: false, session: null };
      session = updateSession(session, copyPoint(point));
      return { updated: true, session, snapshot: snapshot() };
    }

    function preview() {
      return session ? previewSpec(session) : null;
    }

    function finish(input = {}) {
      if (!session) return { hadSession: false, intent: null };
      const intent = finishSession(session, input);
      session = null;
      pointerId = null;
      return { hadSession: true, intent };
    }

    function clear() {
      const hadSession = Boolean(session);
      session = null;
      pointerId = null;
      return { cleared: hadSession };
    }

    function shouldHandlePointer(nextPointerId) {
      return pointerId == null || normalizePointerId(nextPointerId) === pointerId;
    }

    return {
      snapshot,
      current: () => session,
      start,
      update,
      preview,
      finish,
      clear,
      shouldHandlePointer,
    };
  }

  const api = { createMarqueeSelectionState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCMarqueeSelectionState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
