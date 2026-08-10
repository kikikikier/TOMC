(function initEditLockLocalStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCEditLockLocalState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createEditLockLocalStateModule() {
  function normalizeObjectId(objectId) {
    const value = String(objectId || "").trim();
    return value || null;
  }

  function createEditLockLocalState() {
    let activeEditLockId = null;

    function activeId() {
      return activeEditLockId;
    }

    function snapshot() {
      return {
        activeEditLockId,
      };
    }

    function isActive(objectId) {
      const normalized = normalizeObjectId(objectId);
      return Boolean(normalized && activeEditLockId === normalized);
    }

    function setActive(objectId) {
      const normalized = normalizeObjectId(objectId);
      if (!normalized) return { action: "skip", reason: "missing-object-id" };
      const previousObjectId = activeEditLockId;
      activeEditLockId = normalized;
      return {
        action: "activated",
        objectId: normalized,
        previousObjectId,
        changed: previousObjectId !== normalized,
      };
    }

    function clear(reason = "clear") {
      if (!activeEditLockId) return { action: "skip", reason: "missing-active-lock" };
      const objectId = activeEditLockId;
      activeEditLockId = null;
      return {
        action: "cleared",
        reason,
        objectId,
      };
    }

    function clearIfActive(objectId, reason = "clear") {
      const normalized = normalizeObjectId(objectId);
      if (!activeEditLockId) return { action: "skip", reason: "missing-active-lock" };
      if (!normalized) return { action: "skip", reason: "missing-object-id", activeEditLockId };
      if (activeEditLockId !== normalized) {
        return {
          action: "skip",
          reason: "stale-lock-response",
          objectId: normalized,
          activeEditLockId,
        };
      }
      return clear(reason);
    }

    function releaseIfActive(objectId) {
      const normalized = normalizeObjectId(objectId);
      if (!activeEditLockId) return { action: "skip", reason: "missing-active-lock" };
      if (!normalized) return { action: "skip", reason: "missing-object-id", activeEditLockId };
      if (activeEditLockId !== normalized) {
        return {
          action: "skip",
          reason: "inactive-lock",
          objectId: normalized,
          activeEditLockId,
        };
      }
      return clear("release");
    }

    return {
      activeId,
      clear,
      clearIfActive,
      isActive,
      releaseIfActive,
      setActive,
      snapshot,
    };
  }

  return {
    createEditLockLocalState,
  };
});
