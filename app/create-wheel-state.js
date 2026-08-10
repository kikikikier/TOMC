(function initCreateWheelStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCCreateWheelState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createCreateWheelStateModule() {
  function normalizedPointerId(pointerId) {
    return pointerId === undefined ? null : pointerId;
  }

  function removeOverlay(overlay) {
    if (!overlay || typeof overlay.remove !== "function") return false;
    overlay.remove();
    return true;
  }

  function snapshotFrom(session, pointerId) {
    return {
      open: Boolean(session),
      mode: session ? String(session.mode || "drag") : null,
      pointerId: session ? pointerId : null,
      hasOverlay: Boolean(session?.overlay),
      selection: session?.selection ? { ...session.selection } : null,
      connector: Boolean(session?.connector),
    };
  }

  function createCreateWheelState() {
    let session = null;
    let retainedPointerId = null;

    function snapshot() {
      return snapshotFrom(session, retainedPointerId);
    }

    function current() {
      return session;
    }

    function hasOpen() {
      return Boolean(session);
    }

    function pointerId() {
      return retainedPointerId;
    }

    function clear(options = {}) {
      if (!session) return { cleared: false, removedOverlay: false };
      const overlay = session.overlay || null;
      session = null;
      retainedPointerId = null;
      const removedOverlay = options.removeOverlay === false ? false : removeOverlay(overlay);
      return { cleared: true, removedOverlay };
    }

    function open(nextSession, options = {}) {
      clear();
      session = nextSession ? { ...nextSession } : null;
      retainedPointerId = session ? normalizedPointerId(options.pointerId) : null;
      return current();
    }

    function update(nextSession) {
      if (!session || !nextSession) return null;
      const overlay = nextSession.overlay || session.overlay || null;
      session = { ...nextSession };
      if (overlay) session.overlay = overlay;
      return current();
    }

    function attachOverlay(overlay) {
      if (!session) return { attached: false };
      session = { ...session, overlay };
      return { attached: true, overlay };
    }

    function setPointerId(pointerIdValue) {
      retainedPointerId = normalizedPointerId(pointerIdValue);
      return retainedPointerId;
    }

    function shouldAcceptPointer(pointerIdValue) {
      return !session || retainedPointerId === null || retainedPointerId === pointerIdValue;
    }

    return {
      snapshot,
      current,
      hasOpen,
      pointerId,
      open,
      update,
      attachOverlay,
      setPointerId,
      shouldAcceptPointer,
      clear,
    };
  }

  return { createCreateWheelState };
});
