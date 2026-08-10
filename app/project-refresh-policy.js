(function initProjectRefreshPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectRefreshPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectRefreshPolicyModule() {
  function createProjectRefreshPolicy(options = {}) {
    const now = typeof options.now === "function" ? options.now : Date.now;
    return {
      decideRequest,
      decideSuccess(input = {}) {
        return decideSuccess(input, now);
      },
      decideFailure,
    };
  }

  function decideRequest(input = {}) {
    if (!input.projectApiAvailable) return { action: "skip", reason: "project-api-unavailable" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    if (input.loadingProject) return { action: "skip", reason: "loading-project" };
    const id = input.shareId || input.currentProjectId || "";
    const path = input.shareId
      ? `/api/public/projects/${encodeURIComponent(id)}`
      : `/api/projects/${encodeURIComponent(id)}`;
    return {
      action: "fetch",
      path,
    };
  }

  function decideSuccess(input = {}, now = Date.now) {
    const data = input.data && typeof input.data === "object" ? input.data : {};
    const project = data.project || data;
    return {
      action: "apply",
      project,
      source: project.source || "",
      remoteUpdatedAt: Number(project.updatedAt || now()),
      status: input.status || "Updated",
    };
  }

  function decideFailure() {
    return {
      action: "status",
      status: "Offline",
    };
  }

  return {
    createProjectRefreshPolicy,
    decideRequest,
    decideSuccess,
    decideFailure,
  };
});
