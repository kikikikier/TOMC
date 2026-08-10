(function initShapeResizeState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function sessionNodeId(session) {
    return session?.node?.id ? String(session.node.id) : null;
  }

  function copyTrackSizes(values) {
    return Array.isArray(values) ? values.map((value) => Number(value) || 0) : null;
  }

  function createShapeResizeState(adapters = {}) {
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
        handle: String(session?.handle || ""),
        tableColumns: Math.max(0, Math.trunc(Number(session?.tableColumns) || 0)),
        tableRows: Math.max(0, Math.trunc(Number(session?.tableRows) || 0)),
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
        startColWidths: copyTrackSizes(input.startColWidths),
        startRowHeights: copyTrackSizes(input.startRowHeights),
        tableColumns: Math.max(0, Math.trunc(Number(input.tableColumns) || 0)),
        tableRows: Math.max(0, Math.trunc(Number(input.tableRows) || 0)),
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
        startColWidths: session.startColWidths,
        startRowHeights: session.startRowHeights,
        tableColumns: session.tableColumns,
        tableRows: session.tableRows,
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

  const api = { createShapeResizeState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCShapeResizeState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
