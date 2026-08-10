(function initObjectRotateState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function sessionNodeId(session) {
    return session?.node?.id ? String(session.node.id) : null;
  }

  function createObjectRotateState(adapters = {}) {
    const startSession = adapters.startSession || (() => null);
    const updateSession = adapters.updateSession || (() => null);
    const finishSession = adapters.finishSession || (() => null);
    let session = null;
    let pointerId = null;

    function snapshot() {
      return {
        active: Boolean(session),
        pointerId,
        hasSession: Boolean(session),
        nodeId: sessionNodeId(session),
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
      finish,
      clear,
      shouldHandlePointer,
    };
  }

  const api = { createObjectRotateState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCObjectRotateState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
