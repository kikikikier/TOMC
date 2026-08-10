(function initEditLockTransportPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCEditLockTransportPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createEditLockTransportPolicyModule() {
  const LOCK_PATH = "/api/realtime/lock";

  function createEditLockTransportPolicy() {
    return {
      decideHeartbeatStart,
      decideRenew,
      decideAcquire,
      decideRelease,
      buildLockBody,
      lockedStatus,
    };
  }

  function decideHeartbeatStart(input = {}) {
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    if (input.isTemplate) return { action: "skip", reason: "template" };
    if (!input.activeEditLockId) return { action: "skip", reason: "missing-active-lock" };
    return { action: "start" };
  }

  function decideRenew(input = {}) {
    if (!input.activeEditLockId) return { action: "skip", reason: "missing-active-lock" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    if (input.isTemplate) return { action: "skip", reason: "template" };
    return {
      action: "request",
      path: LOCK_PATH,
      objectId: input.activeEditLockId,
      body: buildLockBody({
        projectId: input.currentProjectId,
        clientId: input.clientId,
        objectId: input.activeEditLockId,
        locked: true,
        heartbeat: true,
      }),
    };
  }

  function decideAcquire(input = {}) {
    if (!input.objectId) return { action: "skip", reason: "missing-object" };
    if (!input.currentProjectId) return { action: "allow-local", reason: "missing-project" };
    if (input.isTemplate) return { action: "allow-local", reason: "template" };
    if (input.lockedByOther) return { action: "blocked", reason: "locked-by-other" };
    return {
      action: "request",
      path: LOCK_PATH,
      objectId: input.objectId,
      shouldReleaseCurrent: Boolean(input.activeEditLockId && input.activeEditLockId !== input.objectId),
      body: buildLockBody({
        projectId: input.currentProjectId,
        clientId: input.clientId,
        objectId: input.objectId,
        locked: true,
      }),
    };
  }

  function decideRelease(input = {}) {
    if (!input.activeEditLockId) return { action: "skip", reason: "missing-active-lock" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    return {
      action: "request",
      path: LOCK_PATH,
      objectId: input.activeEditLockId,
      body: buildLockBody({
        projectId: input.currentProjectId,
        clientId: input.clientId,
        objectId: input.activeEditLockId,
        locked: false,
      }),
    };
  }

  function buildLockBody(input = {}) {
    const body = {
      projectId: input.projectId,
      clientId: input.clientId,
      objectId: input.objectId,
      locked: Boolean(input.locked),
    };
    if (input.heartbeat) body.heartbeat = true;
    return body;
  }

  function lockedStatus(response = {}) {
    return `Locked by ${response.lock?.name || "someone"}`;
  }

  return {
    createEditLockTransportPolicy,
    decideHeartbeatStart,
    decideRenew,
    decideAcquire,
    decideRelease,
    buildLockBody,
    lockedStatus,
  };
});
