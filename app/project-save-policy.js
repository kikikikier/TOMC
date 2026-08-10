(function initProjectSavePolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectSavePolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectSavePolicyModule() {
  const DEFAULT_SAVE_DELAY_MS = 650;

  function createProjectSavePolicy(options = {}) {
    const saveDelayMs = normalizeDelay(options.saveDelayMs);
    return {
      decideSchedule: (input) => decideSchedule(input, saveDelayMs),
      decideStart,
      decideBeginResult,
      savePath,
      decideSuccess,
      decideFailure,
    };
  }

  function normalizeDelay(value) {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : DEFAULT_SAVE_DELAY_MS;
  }

  function decideSchedule(input = {}, saveDelayMs = DEFAULT_SAVE_DELAY_MS) {
    if (input.loadingProject || !input.hasSourceElement) return { action: "ignore", reason: "loading-or-missing-source" };
    if (input.boardReadOnly) return { action: "status", status: "View only" };
    if (input.isTemplate) return { action: "status", status: "Template" };
    if (!input.projectApiAvailable || !input.currentProjectId) return { action: "local-draft" };
    if (input.isSaved) return { action: "status", status: "Saved" };
    return {
      action: "schedule",
      status: "Saving...",
      delayMs: saveDelayMs,
    };
  }

  function decideStart(input = {}) {
    if (input.boardReadOnly) return { action: "block", status: "View only" };
    if (input.loadingProject || !input.projectApiAvailable || !input.currentProjectId) {
      return { action: "ignore", reason: "loading-or-unavailable" };
    }
    if (input.isTemplate) return { action: "block", status: "Template" };
    if (input.operationInFlight) return { action: "defer", status: "Live sync pending" };
    return { action: "begin" };
  }

  function decideBeginResult(input = {}) {
    if (!input.beginSaveAccepted) return { action: "defer" };
    if (input.isSaved) {
      return {
        action: "finish-saved",
        status: "Saved",
      };
    }
    return { action: "save" };
  }

  function savePath(input = {}) {
    if (input.shareId) return `/api/public/projects/${encodeURIComponent(input.shareId)}`;
    return `/api/projects/${encodeURIComponent(input.currentProjectId || "")}`;
  }

  function decideSuccess(input = {}) {
    return {
      action: "mark-saved",
      remoteUpdatedAt: Number(input.project?.updatedAt || input.fallbackRemoteUpdatedAt || 0),
      status: "Saved",
    };
  }

  function decideFailure() {
    return {
      action: "status",
      status: "Save failed",
    };
  }

  return {
    createProjectSavePolicy,
    decideSchedule,
    decideStart,
    decideBeginResult,
    savePath,
    decideSuccess,
    decideFailure,
  };
});
