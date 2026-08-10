(function initProjectPollUpdatePolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectPollUpdatePolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectPollUpdatePolicyModule() {
  function createProjectPollUpdatePolicy() {
    return {
      decidePollRequest,
      decideProjectUpdate,
      pollPath,
    };
  }

  function decidePollRequest(input = {}) {
    if (!input.projectApiAvailable) return { action: "skip", reason: "project-api-unavailable" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    if (input.loadingProject || input.saveInFlight) return { action: "skip", reason: "busy-loading-or-saving" };
    if (input.operationInFlight) return { action: "skip", reason: "operation-sync-in-flight" };
    if (input.realtimeOpen) return { action: "skip", reason: "realtime-open" };
    return {
      action: "poll",
      path: pollPath({
        currentProjectId: input.currentProjectId,
        shareId: input.shareId,
      }),
    };
  }

  function pollPath(input = {}) {
    if (input.shareId) return `/api/public/projects/${encodeURIComponent(input.shareId)}`;
    return `/api/projects/${encodeURIComponent(input.currentProjectId || "")}`;
  }

  function decideProjectUpdate(input = {}) {
    if (!input.isRemoteNewer) return { action: "ignore", reason: "not-newer" };
    if (input.remoteSource === input.savedSource) {
      return {
        action: "mark-remote-updated",
        remoteUpdatedAt: input.remoteUpdatedAt,
      };
    }
    if (input.hasUnsavedSource) {
      return {
        action: "remote-changed",
        status: "Remote changed",
      };
    }
    return {
      action: "apply",
      source: input.remoteSource || "",
      remoteUpdatedAt: input.remoteUpdatedAt,
      status: "Updated",
    };
  }

  return {
    createProjectPollUpdatePolicy,
    decidePollRequest,
    decideProjectUpdate,
    pollPath,
  };
});
