(function initViewportPanState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function createViewportPanState(adapters = {}) {
    const startSession = adapters.startSession || (() => null);
    const updateSession = adapters.updateSession || (() => null);
    const finishSession = adapters.finishSession || (() => ({ hadPan: false, suppressContextMenu: false }));
    let session = null;
    let pointerId = null;

    function snapshot() {
      return {
        active: Boolean(session),
        pointerId,
        hasSession: Boolean(session),
      };
    }

    function start(input = {}, options = {}) {
      const nextSession = startSession(input);
      if (!nextSession) {
        session = null;
        pointerId = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      session = nextSession;
      pointerId = normalizePointerId(options.pointerId);
      return { started: true, session, snapshot: snapshot() };
    }

    function update(input = {}) {
      if (!session) return { updated: false, result: null, session: null };
      const result = updateSession(session, input);
      if (!result || !result.session) return { updated: false, result, session };
      session = result.session;
      return { updated: true, result, session, snapshot: snapshot() };
    }

    function finish() {
      const hadSession = Boolean(session);
      const intent = finishSession(session);
      session = null;
      pointerId = null;
      return { hadSession, intent };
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
      finish,
      clear,
      shouldHandlePointer,
    };
  }

  const api = { createViewportPanState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCViewportPanState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
