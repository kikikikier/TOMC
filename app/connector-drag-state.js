(function initConnectorDragState(global) {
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

  function targetIdFromSnap(snap) {
    return String(snap?.targetEl?.dataset?.nodeId || snap?.targetId || "");
  }

  function targetIdFromSession(session) {
    return String(session?.target?.targetId || "");
  }

  function sessionFromId(session) {
    return String(session?.fromId || "");
  }

  function createConnectorDragState(adapters = {}) {
    const startSession = adapters.startSession || (() => null);
    const updateSession = adapters.updateSession || ((session) => session);
    const finishSession = adapters.finishSession || (() => ({ type: "cancel" }));
    let session = null;
    let snap = null;
    let pointerId = null;

    function snapshot() {
      return {
        active: Boolean(session),
        pointerId,
        hasSession: Boolean(session),
        fromId: sessionFromId(session),
        fromPoint: String(session?.fromPoint || ""),
        hasSnap: Boolean(snap),
        targetId: targetIdFromSnap(snap) || targetIdFromSession(session),
      };
    }

    function start(input = {}, options = {}) {
      const nextSession = startSession(input);
      if (!nextSession) {
        session = null;
        snap = null;
        pointerId = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      session = {
        ...nextSession,
        fromId: String(nextSession.fromId || input.fromId || ""),
        fromPoint: String(nextSession.fromPoint || input.fromPoint || ""),
        start: copyPoint(nextSession.start || input.start),
      };
      snap = null;
      pointerId = normalizePointerId(options.pointerId);
      return { started: true, session, snapshot: snapshot() };
    }

    function update(input = {}) {
      if (!session) return { updated: false, session: null, snap: null };
      const nextSession = updateSession(session, input.target || null);
      if (!nextSession) return { updated: false, session, snap };
      session = nextSession;
      snap = input.snap || null;
      return { updated: true, session, snap, snapshot: snapshot() };
    }

    function finish(input = {}) {
      if (!session) return { hadSession: false, intent: { type: "cancel" }, session: null, snap: null };
      const consumedSession = session;
      const consumedSnap = snap;
      const target = Object.prototype.hasOwnProperty.call(input, "target")
        ? input.target
        : consumedSession.target;
      const intent = finishSession(consumedSession, target) || { type: "cancel" };
      session = null;
      snap = null;
      pointerId = null;
      return { hadSession: true, intent, session: consumedSession, snap: consumedSnap };
    }

    function clear() {
      const hadSession = Boolean(session);
      session = null;
      snap = null;
      pointerId = null;
      return { cleared: hadSession, session: null, snap: null };
    }

    function shouldHandlePointer(nextPointerId) {
      return pointerId == null || normalizePointerId(nextPointerId) === pointerId;
    }

    return {
      snapshot,
      current: () => session,
      currentSnap: () => snap,
      start,
      update,
      finish,
      clear,
      shouldHandlePointer,
    };
  }

  const api = { createConnectorDragState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCConnectorDragState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
