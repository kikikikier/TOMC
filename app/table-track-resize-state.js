(function initTableTrackResizeState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function sessionNodeId(session) {
    return session?.node?.id ? String(session.node.id) : null;
  }

  function normalizeAxis(axis) {
    return axis === "row" ? "row" : axis === "col" ? "col" : "";
  }

  function copySizes(values) {
    return Array.isArray(values) ? values.map((value) => Number(value) || 0) : [];
  }

  function createTableTrackResizeState(adapters = {}) {
    const startSession = adapters.startSession || (() => null);
    const updateSession = adapters.updateSession || (() => null);
    const finishSession = adapters.finishSession || (() => null);
    let session = null;
    let pointerId = null;

    function snapshot() {
      const sizes = Array.isArray(session?.currentSizes) ? session.currentSizes : session?.startSizes;
      return {
        active: Boolean(session),
        pointerId,
        hasSession: Boolean(session),
        nodeId: sessionNodeId(session),
        axis: normalizeAxis(session?.axis),
        index: session ? Math.max(0, Math.trunc(Number(session.index) || 0)) : -1,
        trackCount: Array.isArray(sizes) ? sizes.length : 0,
      };
    }

    function start(input = {}, options = {}) {
      const nextSession = startSession(input);
      if (!nextSession) {
        session = null;
        pointerId = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      session = {
        ...nextSession,
        node: input.node || nextSession.node || null,
        axis: normalizeAxis(nextSession.axis || input.axis) || "col",
        index: Math.max(0, Math.trunc(Number(nextSession.index ?? input.index) || 0)),
        startSizes: copySizes(nextSession.startSizes || input.sizes),
        currentSizes: copySizes(nextSession.currentSizes || nextSession.startSizes || input.sizes),
        grid: input.grid || nextSession.grid || null,
        tableElement: input.tableElement || nextSession.tableElement || null,
      };
      pointerId = normalizePointerId(options.pointerId);
      return { started: true, session, snapshot: snapshot() };
    }

    function update(input = {}) {
      if (!session) return { updated: false, result: null, session: null };
      const result = updateSession(session, input);
      if (!result || !result.session) return { updated: false, result, session };
      session = {
        ...result.session,
        grid: session.grid,
        tableElement: session.tableElement,
      };
      return { updated: true, result, session, snapshot: snapshot() };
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
      update,
      finish,
      clear,
      shouldHandlePointer,
    };
  }

  const api = { createTableTrackResizeState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCTableTrackResizeState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
