(function initInspectorStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCInspectorState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createInspectorStateModule() {
  function normalizeCollapsed(value) {
    if (value === "false") return false;
    if (value === "true") return true;
    return Boolean(value);
  }

  function normalizeReason(reason, fallback = "inspector-update") {
    return typeof reason === "string" && reason.trim() ? reason.trim() : fallback;
  }

  function cloneBlock(block) {
    return block && typeof block === "object" ? { ...block } : null;
  }

  function createInspectorState(options = {}) {
    let collapsed = normalizeCollapsed(options.initialCollapsed);
    let updatingDepth = 0;
    let retainedSourceHighlight = null;

    function isCollapsed() {
      return collapsed;
    }

    function isUpdating() {
      return updatingDepth > 0;
    }

    function snapshot() {
      return {
        collapsed,
        updatingDepth,
        updating: isUpdating(),
        sourceHighlight: cloneBlock(retainedSourceHighlight),
      };
    }

    function setCollapsed(value) {
      const previousCollapsed = collapsed;
      collapsed = Boolean(value);
      return {
        action: "updated",
        collapsed,
        previousCollapsed,
        changed: collapsed !== previousCollapsed,
      };
    }

    function toggleCollapsed() {
      return setCollapsed(!collapsed);
    }

    function beginUpdate(reason = "inspector-update") {
      updatingDepth += 1;
      return {
        action: "began",
        reason: normalizeReason(reason),
        updatingDepth,
        updating: true,
      };
    }

    function endUpdate(reason = "inspector-update") {
      if (updatingDepth <= 0) {
        updatingDepth = 0;
        return {
          action: "skip",
          reason: "not-active",
          updatingDepth,
          updating: false,
        };
      }
      updatingDepth -= 1;
      return {
        action: "ended",
        reason: normalizeReason(reason),
        updatingDepth,
        updating: isUpdating(),
      };
    }

    function setSourceHighlight(block) {
      retainedSourceHighlight = cloneBlock(block);
      return {
        action: retainedSourceHighlight ? "set" : "cleared",
        sourceHighlight: cloneBlock(retainedSourceHighlight),
      };
    }

    function clearSourceHighlight() {
      const hadHighlight = Boolean(retainedSourceHighlight);
      retainedSourceHighlight = null;
      return { action: "cleared", hadHighlight };
    }

    function sourceHighlight() {
      return cloneBlock(retainedSourceHighlight);
    }

    return {
      snapshot,
      isCollapsed,
      isUpdating,
      setCollapsed,
      toggleCollapsed,
      beginUpdate,
      endUpdate,
      setSourceHighlight,
      clearSourceHighlight,
      sourceHighlight,
    };
  }

  return { createInspectorState };
});
