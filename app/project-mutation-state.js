(function initProjectMutationStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectMutationState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectMutationStateModule() {
  function normalizeReason(reason, fallback = "unspecified") {
    return typeof reason === "string" && reason.trim() ? reason.trim() : fallback;
  }

  function createProjectMutationState() {
    let remoteApplyDepth = 0;
    let operationProjectSaveSuppressDepth = 0;

    function isRemoteApplying() {
      return remoteApplyDepth > 0;
    }

    function isOperationProjectSaveSuppressed() {
      return operationProjectSaveSuppressDepth > 0;
    }

    function snapshot() {
      return {
        remoteApplyDepth,
        remoteApplying: isRemoteApplying(),
        operationProjectSaveSuppressDepth,
        operationProjectSaveSuppressed: isOperationProjectSaveSuppressed(),
      };
    }

    function beginRemoteApply(reason = "remote-apply") {
      remoteApplyDepth += 1;
      return {
        action: "began",
        reason: normalizeReason(reason, "remote-apply"),
        remoteApplyDepth,
        remoteApplying: true,
      };
    }

    function endRemoteApply(reason = "remote-apply") {
      if (remoteApplyDepth <= 0) {
        remoteApplyDepth = 0;
        return {
          action: "skip",
          reason: "not-active",
          remoteApplyDepth,
          remoteApplying: false,
        };
      }
      remoteApplyDepth -= 1;
      return {
        action: "ended",
        reason: normalizeReason(reason, "remote-apply"),
        remoteApplyDepth,
        remoteApplying: isRemoteApplying(),
      };
    }

    function beginOperationProjectSaveSuppression(reason = "board-operation") {
      operationProjectSaveSuppressDepth += 1;
      return {
        action: "began",
        reason: normalizeReason(reason, "board-operation"),
        operationProjectSaveSuppressDepth,
        operationProjectSaveSuppressed: true,
      };
    }

    function endOperationProjectSaveSuppression(reason = "board-operation") {
      if (operationProjectSaveSuppressDepth <= 0) {
        operationProjectSaveSuppressDepth = 0;
        return {
          action: "skip",
          reason: "not-active",
          operationProjectSaveSuppressDepth,
          operationProjectSaveSuppressed: false,
        };
      }
      operationProjectSaveSuppressDepth -= 1;
      return {
        action: "ended",
        reason: normalizeReason(reason, "board-operation"),
        operationProjectSaveSuppressDepth,
        operationProjectSaveSuppressed: isOperationProjectSaveSuppressed(),
      };
    }

    function sourceWriteDecision(options = {}) {
      if (options.history === false) return { action: "skip", reason: "history-disabled" };
      if (isRemoteApplying()) return { action: "skip", reason: "remote-applying" };
      if (isOperationProjectSaveSuppressed()) return { action: "skip", reason: "operation-project-save-suppressed" };
      return { action: "save", reason: "local-write" };
    }

    function localObjectStreamDecision(options = {}) {
      if (!options.objectId) return { action: "skip", reason: "missing-object" };
      if (isRemoteApplying()) return { action: "skip", reason: "remote-applying" };
      if (options.projectLoading) return { action: "skip", reason: "project-loading" };
      return { action: "stream" };
    }

    return {
      snapshot,
      isRemoteApplying,
      isOperationProjectSaveSuppressed,
      beginRemoteApply,
      endRemoteApply,
      beginOperationProjectSaveSuppression,
      endOperationProjectSaveSuppression,
      sourceWriteDecision,
      localObjectStreamDecision,
    };
  }

  return { createProjectMutationState };
});
