(function initRealtimeOperationSyncPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRealtimeOperationSyncPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRealtimeOperationSyncPolicyModule() {
  function createRealtimeOperationSyncPolicy() {
    return {
      decideQueue,
    };
  }

  function decideQueue(input = {}) {
    if (input.boardReadOnly) return { action: "skip", reason: "view-only" };
    if (input.remoteApplying || input.loadingProject) return { action: "skip", reason: "remote-or-loading" };
    if (!input.projectApiAvailable || !input.currentProjectId) return { action: "skip", reason: "unavailable-project" };
    if (input.isTemplate) return { action: "skip", reason: "template" };
    return {
      action: "enqueue",
      status: "Live syncing...",
    };
  }

  return {
    createRealtimeOperationSyncPolicy,
    decideQueue,
  };
});
