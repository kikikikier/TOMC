(function initBoardOperationEnvelopeModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardOperationEnvelope = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardOperationEnvelopeModule() {
  function createBoardOperationEnvelope(options = {}) {
    const now = typeof options.now === "function" ? options.now : Date.now;
    const randomToken = typeof options.randomToken === "function"
      ? options.randomToken
      : () => Math.random().toString(36).slice(2, 7);
    return {
      wrap(operation, context = {}) {
        const timestamp = Number(now());
        const op = {
          id: operationId(timestamp, randomToken()),
          projectId: context.projectId || "local",
          clientId: context.clientId || "",
          timestamp,
          ...(operation || {}),
        };
        if (context.historyAction) op.historyAction = context.historyAction;
        return op;
      },
    };
  }

  function operationId(timestamp, token) {
    return `op-${Number(timestamp || 0).toString(36)}-${String(token || "").slice(0, 7)}`;
  }

  return {
    createBoardOperationEnvelope,
    operationId,
  };
});
