(function initBoardOperationCommitPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardOperationCommitPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardOperationCommitPolicyModule() {
  function createBoardOperationCommitPolicy(options = {}) {
    const applyPolicy = options.applyPolicy;
    const operationEnvelope = options.operationEnvelope;
    const operationMetadata = options.operationMetadata;
    if (!applyPolicy || typeof applyPolicy.decideStart !== "function" || typeof applyPolicy.decideFinish !== "function") {
      throw new Error("Board Operation Commit Policy requires an apply policy adapter");
    }
    if (!operationEnvelope || typeof operationEnvelope.wrap !== "function") {
      throw new Error("Board Operation Commit Policy requires an operation envelope adapter");
    }
    if (!operationMetadata || typeof operationMetadata.telemetryPayload !== "function") {
      throw new Error("Board Operation Commit Policy requires an operation metadata adapter");
    }
    return {
      begin(input = {}) {
        return begin(input, { applyPolicy, operationEnvelope, operationMetadata });
      },
      finish(input = {}) {
        return finish(input, { applyPolicy });
      },
    };
  }

  function begin(input = {}, adapters = {}) {
    const startDecision = adapters.applyPolicy.decideStart({
      boardReadOnly: input.boardReadOnly,
      remote: input.remote,
      skipOperationHistory: input.skipOperationHistory,
    });
    if (startDecision.action === "block") {
      return {
        action: "block",
        status: startDecision.status,
      };
    }
    const operation = adapters.operationEnvelope.wrap(input.operation, {
      projectId: input.projectId,
      clientId: input.clientId,
      historyAction: input.historyAction,
    });
    const shouldLogTelemetry = Boolean(startDecision.logTelemetry);
    return {
      action: "apply",
      operation,
      shouldRecordUndo: Boolean(startDecision.recordUndo),
      shouldRecordLog: Boolean(startDecision.recordLog),
      shouldLogTelemetry,
      telemetryPayload: shouldLogTelemetry ? adapters.operationMetadata.telemetryPayload(operation) : null,
      suppressSourceHistory: Boolean(startDecision.suppressSourceHistory),
      suppressProjectSave: Boolean(startDecision.suppressProjectSave),
    };
  }

  function finish(input = {}, adapters = {}) {
    return adapters.applyPolicy.decideFinish({
      changed: input.changed,
      operation: input.operation,
      remote: input.remote,
      skipRealtime: input.skipRealtime,
    });
  }

  return {
    createBoardOperationCommitPolicy,
    begin,
    finish,
  };
});
