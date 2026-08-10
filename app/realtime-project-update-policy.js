(function initRealtimeProjectUpdatePolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRealtimeProjectUpdatePolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRealtimeProjectUpdatePolicyModule() {
  function createRealtimeProjectUpdatePolicy() {
    return { decide };
  }

  function decide(input = {}) {
    const data = input.data || {};
    if (!data.source) return { action: "ignore", reason: "missing-source" };
    if (data.projectId !== input.currentProjectId) return { action: "ignore", reason: "project-mismatch" };
    if (input.loadingProject || input.saveInFlight) return { action: "ignore", reason: "busy-loading-or-saving" };
    if (input.hasUnsavedSource) return { action: "remote-changed", status: "Remote changed" };
    return { action: "apply", status: "Live update" };
  }

  return {
    createRealtimeProjectUpdatePolicy,
    decide,
  };
});
