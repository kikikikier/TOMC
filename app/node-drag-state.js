(function initNodeDragState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function cleanIdList(values) {
    return Array.isArray(values) ? values.map((value) => String(value || "")).filter(Boolean) : [];
  }

  function sessionNodeId(session) {
    return session?.node?.id ? String(session.node.id) : null;
  }

  function createNodeDragState(adapters = {}) {
    const startSession = adapters.startSession || (() => null);
    const updateDeltaSession = adapters.updateDeltaSession || (() => null);
    const finishSession = adapters.finishSession || (() => null);
    const startBounds = adapters.startBounds || (() => ({ x: 0, y: 0, width: 1, height: 1 }));
    let session = null;
    let pointerId = null;

    function snapshot() {
      const movingIds = cleanIdList(session?.movingIds);
      const allMovingIds = cleanIdList(session?.allMovingIds);
      return {
        active: Boolean(session),
        pointerId,
        hasSession: Boolean(session),
        nodeId: sessionNodeId(session),
        movingIds,
        allMovingIds,
        movingCount: Array.isArray(session?.moving) ? session.moving.length : 0,
        axisLock: session?.axisLock === "x" || session?.axisLock === "y" ? session.axisLock : null,
        assignmentOnly: Boolean(session?.assignmentOnly),
        historyBatched: Boolean(session?.historyBatched),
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

    function updateDelta(input = {}) {
      if (!session) return { updated: false, result: null, session: null };
      const result = updateDeltaSession(session, input);
      if (!result || !result.session) return { updated: false, result, session };
      session = result.session;
      return { updated: true, result, session, snapshot: snapshot() };
    }

    function patch(values = {}) {
      if (!session || !values || typeof values !== "object") return { patched: false, session };
      session = { ...session, ...values };
      return { patched: true, session, snapshot: snapshot() };
    }

    function currentStartBounds() {
      return session ? startBounds(session) : { x: 0, y: 0, width: 1, height: 1 };
    }

    function finish(input = {}) {
      if (!session) return { hadSession: false, intent: null, session: null };
      const consumedSession = session;
      const intent = finishSession(consumedSession, input);
      session = null;
      pointerId = null;
      return { hadSession: true, intent, session: consumedSession };
    }

    function clear() {
      const hadSession = Boolean(session);
      session = null;
      pointerId = null;
      return { cleared: hadSession, session: null };
    }

    function shouldHandlePointer(nextPointerId) {
      return pointerId == null || normalizePointerId(nextPointerId) === pointerId;
    }

    return {
      snapshot,
      current: () => session,
      start,
      updateDelta,
      patch,
      startBounds: currentStartBounds,
      finish,
      clear,
      shouldHandlePointer,
    };
  }

  const api = { createNodeDragState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCNodeDragState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
