(function initInlineAssignDragState(global) {
  "use strict";

  function normalizePointerId(pointerId) {
    if (pointerId == null || pointerId === "") return null;
    const value = Number(pointerId);
    return Number.isFinite(value) ? value : null;
  }

  function safeNodeId(target) {
    return target?.nodeId ? String(target.nodeId) : "";
  }

  function createIntent(session, input = {}) {
    const cancelled = Boolean(input.cancelled);
    const assignmentTarget = input.assignmentTarget || session?.assignmentTarget || null;
    return {
      cancelled,
      shouldAssign: Boolean(session?.moved && assignmentTarget && !cancelled),
      assignmentTarget,
    };
  }

  function createInlineAssignDragState(options = {}) {
    const threshold = Number.isFinite(Number(options.moveThreshold)) ? Number(options.moveThreshold) : 6;
    let session = null;
    let pointerId = null;

    function snapshot() {
      return {
        active: Boolean(session),
        pointerId,
        moved: Boolean(session?.moved),
        nodeId: safeNodeId(session?.target),
        hasTarget: Boolean(session?.target),
        hasChip: Boolean(session?.chip),
      };
    }

    function start(input = {}, options = {}) {
      if (!input.target || !input.chip) {
        session = null;
        pointerId = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      const clientX = Number(input.clientX);
      const clientY = Number(input.clientY);
      session = {
        target: input.target,
        chip: input.chip,
        sourceNode: input.sourceNode || null,
        startClientX: Number.isFinite(clientX) ? clientX : 0,
        startClientY: Number.isFinite(clientY) ? clientY : 0,
        moved: false,
        assignmentTarget: input.assignmentTarget || null,
      };
      pointerId = normalizePointerId(options.pointerId);
      return { started: true, session, snapshot: snapshot() };
    }

    function update(input = {}) {
      if (!session) return { updated: false, session: null };
      const clientX = Number(input.clientX);
      const clientY = Number(input.clientY);
      const dx = Number.isFinite(clientX) ? clientX - session.startClientX : 0;
      const dy = Number.isFinite(clientY) ? clientY - session.startClientY : 0;
      session = {
        ...session,
        moved: Boolean(session.moved || Math.hypot(dx, dy) > threshold),
        assignmentTarget: Object.prototype.hasOwnProperty.call(input, "assignmentTarget") ? input.assignmentTarget : session.assignmentTarget,
      };
      return { updated: true, session, snapshot: snapshot() };
    }

    function finish(input = {}) {
      if (!session) {
        return { hadSession: false, session: null, intent: createIntent(null, input) };
      }
      const consumedSession = session;
      const intent = createIntent(consumedSession, input);
      session = null;
      pointerId = null;
      return { hadSession: true, session: consumedSession, intent };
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

  const api = { createInlineAssignDragState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCInlineAssignDragState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
