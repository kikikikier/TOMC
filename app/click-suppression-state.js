(function initClickSuppressionStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCClickSuppressionState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createClickSuppressionStateModule() {
  function createClickSuppressionState() {
    const state = {
      nodeClick: false,
      viewportClick: false,
      contextMenu: false,
    };

    function suppress(input = {}) {
      if (input.nodeClick) state.nodeClick = true;
      if (input.viewportClick) state.viewportClick = true;
      if (input.contextMenu) state.contextMenu = true;
      return snapshot();
    }

    function suppressNodeAndViewportClick() {
      return suppress({ nodeClick: true, viewportClick: true });
    }

    function suppressNodeClick() {
      return suppress({ nodeClick: true });
    }

    function suppressViewportClick() {
      return suppress({ viewportClick: true });
    }

    function suppressContextMenu() {
      return suppress({ contextMenu: true });
    }

    function consumeFlag(key) {
      if (!state[key]) return false;
      state[key] = false;
      return true;
    }

    function consumeNodeClick() {
      return consumeFlag("nodeClick");
    }

    function consumeViewportClick() {
      return consumeFlag("viewportClick");
    }

    function consumeContextMenu() {
      return consumeFlag("contextMenu");
    }

    function clear() {
      const hadSuppression = state.nodeClick || state.viewportClick || state.contextMenu;
      state.nodeClick = false;
      state.viewportClick = false;
      state.contextMenu = false;
      return { hadSuppression };
    }

    function snapshot() {
      return {
        nodeClick: state.nodeClick,
        viewportClick: state.viewportClick,
        contextMenu: state.contextMenu,
      };
    }

    return {
      suppress,
      suppressNodeAndViewportClick,
      suppressNodeClick,
      suppressViewportClick,
      suppressContextMenu,
      consumeNodeClick,
      consumeViewportClick,
      consumeContextMenu,
      clear,
      snapshot,
    };
  }

  return { createClickSuppressionState };
});
