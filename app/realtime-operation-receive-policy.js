(function initRealtimeOperationReceivePolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRealtimeOperationReceivePolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRealtimeOperationReceivePolicyModule() {
  function createRealtimeOperationReceivePolicy() {
    return { decide };
  }

  function decide(input = {}) {
    const data = input.data || {};
    const op = data.operation;
    if (!op) return { action: "ignore", reason: "missing-operation" };
    if (data.projectId !== input.currentProjectId) return { action: "ignore", reason: "project-mismatch" };
    if (data.clientId === input.clientId) return { action: "ignore", reason: "own-client" };
    if (op.clientId === input.clientId) return { action: "ignore", reason: "own-operation" };
    if (input.loadingProject || input.saveInFlight) return { action: "ignore", reason: "busy-loading-or-saving" };
    const hasLocalPending = Boolean(input.hasLocalPending);
    if (input.hasUnsavedSource && !hasLocalPending) {
      return { action: "remote-changed", status: "Remote changed" };
    }
    if (!input.targetsAvailable) {
      return { action: "fallback", status: "Live fallback" };
    }
    return {
      action: "apply",
      hasLocalPending,
      markSavedAfterApply: !hasLocalPending,
      status: hasLocalPending ? "Live merge pending" : "Live operation",
    };
  }

  return {
    createRealtimeOperationReceivePolicy,
    decide,
  };
});
