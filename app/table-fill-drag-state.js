(function initTableFillDragState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function cellIndex(value) {
    const next = Number(value);
    return Number.isFinite(next) ? Math.max(0, Math.trunc(next)) : -1;
  }

  function sourceLength(session) {
    return session ? String(session.sourceValue ?? "").length : 0;
  }

  function emptySnapshot(pointerId = null) {
    return {
      active: false,
      pointerId,
      hasSession: false,
      tableId: "",
      startRow: -1,
      startCol: -1,
      currentRow: -1,
      currentCol: -1,
      sourceLength: 0,
    };
  }

  function createTableFillDragState() {
    let session = null;
    let pointerId = null;

    function snapshot() {
      if (!session) return emptySnapshot(pointerId);
      return {
        active: true,
        pointerId,
        hasSession: true,
        tableId: String(session.tableId || ""),
        startRow: session.startRow,
        startCol: session.startCol,
        currentRow: session.currentRow,
        currentCol: session.currentCol,
        sourceLength: sourceLength(session),
      };
    }

    function start(input = {}, options = {}) {
      const tableId = String(input.tableId || "");
      const startRow = cellIndex(input.startRow);
      const startCol = cellIndex(input.startCol);
      if (!tableId || startRow < 0 || startCol < 0) {
        session = null;
        pointerId = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      session = {
        tableId,
        startRow,
        startCol,
        currentRow: startRow,
        currentCol: startCol,
        sourceValue: String(input.sourceValue ?? ""),
      };
      pointerId = normalizePointerId(options.pointerId);
      return { started: true, session, snapshot: snapshot() };
    }

    function update(input = {}) {
      if (!session) return { updated: false, changed: false, session: null };
      const row = cellIndex(input.row);
      const col = cellIndex(input.col);
      if (row < 0 || col < 0) return { updated: false, changed: false, session };
      const changed = row !== session.currentRow || col !== session.currentCol;
      session = {
        ...session,
        currentRow: row,
        currentCol: col,
      };
      return { updated: true, changed, session, snapshot: snapshot() };
    }

    function finish() {
      if (!session) return { hadSession: false, session: null };
      const consumedSession = session;
      session = null;
      pointerId = null;
      return { hadSession: true, session: consumedSession };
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

  const api = { createTableFillDragState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCTableFillDragState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
