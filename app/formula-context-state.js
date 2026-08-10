(function initFormulaContextStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFormulaContextState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createFormulaContextStateModule() {
  function sizeOf(collection) {
    return collection && typeof collection.size === "number" ? collection.size : 0;
  }

  function snapshotFor(context, revision) {
    return {
      revision,
      hasContext: Boolean(context),
      tableCount: sizeOf(context?.tables),
      nodeValueCount: sizeOf(context?.nodeValues),
      pluginOutputCount: sizeOf(context?.pluginOutputs),
      cacheSize: sizeOf(context?.cache),
      evaluatingCount: sizeOf(context?.evaluating),
    };
  }

  function createFormulaContextState(options = {}) {
    const createContext = typeof options.createContext === "function" ? options.createContext : () => null;
    let context = null;
    let revision = 0;

    function current() {
      return context;
    }

    function snapshot() {
      return snapshotFor(context, revision);
    }

    function refresh(layout) {
      context = createContext(layout);
      revision += 1;
      return context;
    }

    function ensure(layout) {
      return context || refresh(layout);
    }

    function clear() {
      context = null;
      return snapshot();
    }

    return {
      current,
      snapshot,
      refresh,
      ensure,
      clear,
    };
  }

  return {
    createFormulaContextState,
  };
});
