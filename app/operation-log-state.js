(function initOperationLogStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCOperationLogState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createOperationLogStateModule() {
  function normalizeMode(mode) {
    return mode === "errors" ? "errors" : "ops";
  }

  function normalizeFilter(value) {
    return String(value || "").trim().toLowerCase();
  }

  function derivedState(mode, filter) {
    const normalizedMode = normalizeMode(mode);
    const isErrors = normalizedMode === "errors";
    return {
      mode: normalizedMode,
      filter: normalizeFilter(filter),
      isOps: !isErrors,
      isErrors,
      placeholder: isErrors ? "kind, user, object id" : "type or object id",
      copyStatus: isErrors ? "Copied client error log" : "Copied operation log",
      clearStatus: isErrors ? "Cleared local error view" : "Cleared operation log",
    };
  }

  function createOperationLogState() {
    let mode = "ops";
    let filter = "";

    function read() {
      return derivedState(mode, filter);
    }

    function setMode(nextMode) {
      mode = normalizeMode(nextMode);
      return read();
    }

    function setFilter(nextFilter) {
      filter = normalizeFilter(nextFilter);
      return read();
    }

    function clearFilter() {
      filter = "";
      return read();
    }

    function shouldRefreshClientErrors() {
      return mode === "errors";
    }

    return {
      read,
      setMode,
      setFilter,
      clearFilter,
      shouldRefreshClientErrors,
    };
  }

  return {
    createOperationLogState,
    normalizeMode,
    normalizeFilter,
  };
});
