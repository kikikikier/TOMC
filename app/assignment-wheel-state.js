(function initAssignmentWheelState(global) {
  "use strict";

  function safeSourceId(sourceNode) {
    return sourceNode?.id ? String(sourceNode.id) : "";
  }

  function createAssignmentWheelState(options = {}) {
    const controller = options.controller;
    if (!controller) throw new Error("Assignment Wheel State requires an interaction controller");
    let session = null;

    function snapshot() {
      return {
        active: Boolean(session),
        sourceId: safeSourceId(session?.sourceNode) || String(session?.sourceId || ""),
        targetCount: Array.isArray(session?.targets) ? session.targets.length : 0,
        activeIndex: Number.isFinite(Number(session?.activeIndex)) ? Number(session.activeIndex) : -1,
        hasActiveTarget: Boolean(session?.activeTarget),
        hasOverlay: Boolean(session?.overlay),
        hasSvg: Boolean(session?.svg),
      };
    }

    function current() {
      return session;
    }

    function matchesSource(sourceNode) {
      return Boolean(session && safeSourceId(sourceNode) && safeSourceId(sourceNode) === safeSourceId(session.sourceNode));
    }

    function start(input = {}) {
      const sourceNode = input.sourceNode || null;
      const sourceId = safeSourceId(sourceNode);
      if (!sourceId || !input.overlay || !input.svg) {
        session = null;
        return { started: false, session: null, snapshot: snapshot() };
      }
      const controllerSession = controller.startAssignmentWheelSession({
        sourceId,
        center: input.center,
        targets: input.targets,
      });
      session = {
        ...controllerSession,
        overlay: input.overlay,
        svg: input.svg,
        sourceNode,
      };
      return { started: true, session, snapshot: snapshot() };
    }

    function refresh(input = {}) {
      if (!matchesSource(input.sourceNode)) {
        return { refreshed: false, session };
      }
      const controllerSession = controller.refreshAssignmentWheelSession(session, {
        center: input.center,
        targets: input.targets,
      });
      session = {
        ...session,
        ...controllerSession,
      };
      return { refreshed: true, session, snapshot: snapshot() };
    }

    function update(input = {}) {
      if (!session) return { updated: false, session: null, activeTarget: null };
      const controllerSession = controller.updateAssignmentWheelSession(session, {
        localX: input.localX,
        localY: input.localY,
      });
      session = {
        ...session,
        ...controllerSession,
      };
      return { updated: true, session, activeTarget: session.activeTarget || null, snapshot: snapshot() };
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
      matchesSource,
      start,
      refresh,
      update,
      clear,
    };
  }

  const api = { createAssignmentWheelState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCAssignmentWheelState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
