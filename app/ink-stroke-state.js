(function initInkStrokeState(global) {
  "use strict";

  function createInkStrokeState(options = {}) {
    const controller = options.controller;
    if (!controller) throw new Error("Ink Stroke State requires an interaction controller");
    let session = null;

    function snapshot() {
      return {
        active: Boolean(session),
        pointCount: Array.isArray(session?.points) ? session.points.length : 0,
        hasPreview: Boolean(session?.preview),
      };
    }

    function current() {
      return session;
    }

    function hasActive() {
      return Boolean(session);
    }

    function start(input = {}) {
      if (!input.point || !input.preview) {
        session = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      const controllerSession = controller.startInkStrokeSession({ point: input.point });
      session = {
        ...controllerSession,
        preview: input.preview,
      };
      return { started: true, session, snapshot: snapshot() };
    }

    function update(point, options = {}) {
      if (!session) return { updated: false, pointAdded: false, session: null };
      const strokeUpdate = controller.updateInkStrokeSession(session, point, options);
      if (strokeUpdate?.session) {
        session = {
          ...session,
          ...strokeUpdate.session,
        };
      }
      return {
        updated: true,
        pointAdded: Boolean(strokeUpdate?.pointAdded),
        session,
        snapshot: snapshot(),
      };
    }

    function previewSpec(options = {}) {
      if (!session) return null;
      return controller.inkStrokePreviewSpec(session, options);
    }

    function finish(input = {}, options = {}) {
      if (!session) return { hadSession: false, session: null, commit: null };
      const strokeFinish = controller.finishInkStrokeSession(session, input, options);
      const consumedSession = {
        ...session,
        ...(strokeFinish?.session || {}),
      };
      session = null;
      return {
        hadSession: true,
        session: consumedSession,
        commit: strokeFinish?.commit || null,
        snapshot: snapshot(),
      };
    }

    function clear() {
      if (!session) return { cleared: false, session: null };
      const consumedSession = session;
      session = null;
      return { cleared: true, session: consumedSession, snapshot: snapshot() };
    }

    return {
      snapshot,
      current,
      hasActive,
      start,
      update,
      previewSpec,
      finish,
      clear,
    };
  }

  const api = { createInkStrokeState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCInkStrokeState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
