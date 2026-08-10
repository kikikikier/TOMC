(function initOperationSyncStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCOperationSyncState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createOperationSyncStateModule() {
  function createOperationSyncState() {
    let chain = Promise.resolve();
    let inFlight = 0;

    function enqueue(task, hooks = {}) {
      if (typeof task !== "function") return chain;
      inFlight += 1;
      hooks.onQueued?.(inFlight);
      chain = chain
        .then(() => Promise.resolve().then(task))
        .catch((error) => {
          hooks.onError?.(error);
        })
        .finally(() => {
          inFlight = Math.max(0, inFlight - 1);
          hooks.onSettled?.(inFlight);
          if (inFlight === 0) hooks.onDrain?.();
        });
      return chain;
    }

    function inFlightCount() {
      return inFlight;
    }

    function hasInFlight() {
      return inFlight > 0;
    }

    return {
      enqueue,
      inFlight: inFlightCount,
      hasInFlight,
    };
  }

  return { createOperationSyncState };
});
