(function initOperationLogPresenterModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCOperationLogPresenter = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createOperationLogPresenterModule() {
  function createOperationLogPresenter(options = {}) {
    const operationMetadata = options.operationMetadata || {};
    return {
      operationView: (input) => operationView(input, operationMetadata),
      clientErrorView,
    };
  }

  function normalizedFilter(value) {
    return String(value || "").trim().toLowerCase();
  }

  function boundedNewestFirst(items, limit = 80) {
    const safeLimit = Math.max(0, Number(limit || 80));
    return items.slice(-safeLimit).reverse();
  }

  function operationSearchText(op, operationMetadata) {
    if (typeof operationMetadata.searchText === "function") return operationMetadata.searchText(op);
    return `${op?.type || ""} ${op?.id || ""} ${op?.objectId || ""}`.toLowerCase();
  }

  function operationTarget(op, operationMetadata) {
    if (typeof operationMetadata.targetLabel === "function") return operationMetadata.targetLabel(op);
    return op?.objectId ? `#${op.objectId}` : "";
  }

  function operationCode(op) {
    const action = op?.historyAction ? `${op.historyAction}: ` : "";
    return `${action}${op?.type || "operation"}`;
  }

  function operationView(input = {}, operationMetadata = {}) {
    const entries = Array.isArray(input.entries) ? input.entries : [];
    const filter = normalizedFilter(input.filter);
    const filtered = entries.filter((op) => !filter || operationSearchText(op, operationMetadata).includes(filter));
    return {
      emptyLabel: "No operations yet",
      rows: boundedNewestFirst(filtered, input.limit).map((op) => ({
        id: op.id,
        code: operationCode(op),
        target: operationTarget(op, operationMetadata),
        timestamp: op.timestamp,
      })),
    };
  }

  function clientErrorSearchText(item) {
    return [
      item?.kind || "",
      item?.level || "",
      item?.message || "",
      item?.projectId || "",
      item?.clientId || "",
      item?.selectedId || "",
      ...(Array.isArray(item?.selectedIds) ? item.selectedIds : []),
    ].join(" ").toLowerCase();
  }

  function clientErrorTarget(item) {
    return [
      item?.projectId || "",
      item?.selectedId ? `#${item.selectedId}` : "",
      ...(Array.isArray(item?.selectedIds) ? item.selectedIds : []),
      item?.clientId || "",
    ].filter(Boolean).join(" \u00b7 ");
  }

  function clientErrorView(input = {}) {
    const entries = Array.isArray(input.entries) ? input.entries : [];
    const filter = normalizedFilter(input.filter);
    const filtered = entries.filter((item) => !filter || clientErrorSearchText(item).includes(filter));
    return {
      emptyLabel: input.loading ? "Loading client errors..." : "No client errors logged",
      rows: boundedNewestFirst(filtered, input.limit).map((item) => ({
        id: item.id,
        kind: item.kind || item.level || "error",
        message: item.message || "Client error",
        target: clientErrorTarget(item),
        timestamp: item.receivedAt || item.occurredAt,
      })),
    };
  }

  return {
    createOperationLogPresenter,
    operationView,
    clientErrorView,
    clientErrorSearchText,
  };
});
