(function initBoardClipboardStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardClipboardState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardClipboardStateModule() {
  function cloneFragment(fragment) {
    if (!fragment) return null;
    return JSON.parse(JSON.stringify(fragment));
  }

  function isValidFragment(fragment) {
    return Boolean(fragment && Array.isArray(fragment.items) && fragment.items.length);
  }

  function fragmentCounts(fragment) {
    if (!fragment) return { hasFragment: false, itemCount: 0, nodeCount: 0, arrowCount: 0 };
    return {
      hasFragment: true,
      itemCount: Array.isArray(fragment.items) ? fragment.items.length : 0,
      nodeCount: Array.isArray(fragment.nodeIds) ? fragment.nodeIds.length : 0,
      arrowCount: Array.isArray(fragment.arrowIds) ? fragment.arrowIds.length : 0,
    };
  }

  function createBoardClipboardState() {
    let fragment = null;

    function store(input) {
      if (!isValidFragment(input)) {
        return { stored: false, ...snapshot() };
      }
      fragment = cloneFragment(input);
      return { stored: true, ...snapshot() };
    }

    function read() {
      return cloneFragment(fragment);
    }

    function clear() {
      const hadFragment = Boolean(fragment);
      fragment = null;
      return { hadFragment };
    }

    function snapshot() {
      return fragmentCounts(fragment);
    }

    return {
      store,
      read,
      clear,
      snapshot,
    };
  }

  return { createBoardClipboardState };
});
