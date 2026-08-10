(function initBoardOperationApplyPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardOperationApplyPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardOperationApplyPolicyModule() {
  function createBoardOperationApplyPolicy() {
    return {
      decideStart,
      decideFinish,
    };
  }

  function decideStart(input = {}) {
    if (input.boardReadOnly && !input.remote) {
      return {
        action: "block",
        status: "View only",
      };
    }
    return {
      action: "apply",
      recordUndo: !input.skipOperationHistory,
      recordLog: true,
      logTelemetry: !input.remote,
      suppressSourceHistory: true,
      suppressProjectSave: true,
    };
  }

  function decideFinish(input = {}) {
    const operation = input.operation || {};
    const changed = Boolean(input.changed);
    return {
      shouldSyncRealtime: !input.remote && !input.skipRealtime,
      preservePositions: changed && operation.type === "object.move" && Array.isArray(operation.preserved)
        ? operation.preserved
        : null,
      renderAfterApply: Boolean(changed && operation.type === "object.create" && operation.render !== false),
    };
  }

  return {
    createBoardOperationApplyPolicy,
    decideStart,
    decideFinish,
  };
});
