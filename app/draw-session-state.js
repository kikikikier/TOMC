(function initDrawSessionState(global) {
  "use strict";

  const slots = new Set(["shape", "object"]);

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

  function assertSlot(slot) {
    if (!slots.has(slot)) throw new Error(`Unknown draw session slot: ${slot}`);
  }

  function createDrawSessionState(adapters = {}) {
    const startSession = adapters.startSession || ((input) => ({
      kind: input.kind,
      start: copyPoint(input.point),
      current: copyPoint(input.point),
    }));
    const updateSession = adapters.updateSession || ((session, point) => ({
      ...session,
      current: copyPoint(point),
    }));
    const sessions = {
      shape: null,
      object: null,
    };

    function slotSnapshot(slot) {
      const session = sessions[slot];
      return {
        active: Boolean(session),
        pointerId: session ? session.pointerId : null,
        hasPreview: Boolean(session?.preview),
      };
    }

    function snapshot() {
      return {
        shape: slotSnapshot("shape"),
        object: slotSnapshot("object"),
        active: Boolean(sessions.shape || sessions.object),
      };
    }

    function current(slot) {
      assertSlot(slot);
      return sessions[slot];
    }

    function start(slot, input = {}, handles = {}) {
      assertSlot(slot);
      const session = startSession({
        ...input,
        point: copyPoint(input.point),
      });
      sessions[slot] = {
        ...session,
        preview: handles.preview || null,
        pointerId: normalizePointerId(handles.pointerId),
      };
      return {
        started: true,
        session: sessions[slot],
        snapshot: snapshot(),
      };
    }

    function update(slot, point = {}) {
      assertSlot(slot);
      const session = sessions[slot];
      if (!session) return { updated: false, session: null, snapshot: snapshot() };
      const updatedSession = updateSession(session, copyPoint(point));
      sessions[slot] = {
        ...updatedSession,
        preview: session.preview || null,
        pointerId: session.pointerId,
      };
      return {
        updated: true,
        session: sessions[slot],
        snapshot: snapshot(),
      };
    }

    function finish(slot) {
      assertSlot(slot);
      const session = sessions[slot];
      sessions[slot] = null;
      return {
        hadSession: Boolean(session),
        session: session || null,
      };
    }

    function clear(slot) {
      assertSlot(slot);
      const session = sessions[slot];
      sessions[slot] = null;
      return {
        cleared: Boolean(session),
        session: session || null,
      };
    }

    function hasActive() {
      return Boolean(sessions.shape || sessions.object);
    }

    function shouldHandlePointer(slot, pointerId) {
      assertSlot(slot);
      const session = sessions[slot];
      if (!session || session.pointerId == null) return true;
      return normalizePointerId(pointerId) === session.pointerId;
    }

    return {
      snapshot,
      current,
      start,
      update,
      finish,
      clear,
      hasActive,
      shouldHandlePointer,
    };
  }

  const api = { createDrawSessionState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCDrawSessionState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
