(function initRealtimeOperationTransportPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRealtimeOperationTransportPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRealtimeOperationTransportPolicyModule() {
  const LIVE_SAVED_STATUS = "Live saved";

  function createRealtimeOperationTransportPolicy() {
    return {
      buildPayload,
      decideResponse,
    };
  }

  function buildPayload(input = {}) {
    const payload = {
      projectId: input.projectId,
      clientId: input.clientId,
      operation: input.operation,
      source: input.source,
      baseUpdatedAt: input.baseUpdatedAt,
    };
    if (input.shareId) payload.shareId = input.shareId;
    return payload;
  }

  function decideResponse(input = {}) {
    const data = input.data && typeof input.data === "object" ? input.data : {};
    const project = data.project || null;
    const retryCount = Number(input.retryCount || 0);
    if (!input.ok) {
      if (Number(input.status) === 409 && data.conflict && project && retryCount < 2) {
        return {
          action: "rebase",
          project,
          nextRetryCount: retryCount + 1,
        };
      }
      return {
        action: "error",
        errorMessage: `${input.status || 0} ${input.statusText || ""}`.trim(),
        shouldScheduleSave: input.currentProjectId === input.projectId && input.currentSource === input.liveSource,
      };
    }
    if (!project) return { action: "ignore" };
    const shouldRenderProjectSelect = input.currentProjectId === input.projectId;
    const remoteUpdatedAt = shouldRenderProjectSelect
      ? Number(project.updatedAt || input.remoteUpdatedAt || 0)
      : null;
    const shouldMarkSaved = shouldRenderProjectSelect && input.currentSource === input.liveSource;
    return {
      action: "apply-project",
      project,
      shouldRenderProjectSelect,
      remoteUpdatedAt,
      shouldMarkSaved,
      savedSource: shouldMarkSaved ? input.liveSource : "",
      status: shouldMarkSaved ? LIVE_SAVED_STATUS : "",
    };
  }

  return {
    createRealtimeOperationTransportPolicy,
    buildPayload,
    decideResponse,
  };
});
