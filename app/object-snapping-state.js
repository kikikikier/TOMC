(function initObjectSnappingStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCObjectSnappingState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createObjectSnappingStateModule() {
  function normalizeEnabled(value) {
    if (value === false || value === "false" || value === "off" || value === 0 || value === "0") return false;
    return true;
  }

  function createObjectSnappingState(options = {}) {
    let enabled = normalizeEnabled(options.initialEnabled);

    function isEnabled() {
      return enabled;
    }

    function setEnabled(value) {
      const nextEnabled = normalizeEnabled(value);
      const changed = nextEnabled !== enabled;
      enabled = nextEnabled;
      return { enabled, changed };
    }

    function toggle() {
      return setEnabled(!enabled);
    }

    function snapIntent(input = {}) {
      const axisConstrained = Boolean(input.axisConstrained);
      return {
        enabled,
        axisConstrained,
        active: enabled || axisConstrained,
      };
    }

    function snapshot() {
      return { enabled };
    }

    return {
      isEnabled,
      setEnabled,
      snapshot,
      snapIntent,
      toggle,
    };
  }

  return {
    createObjectSnappingState,
    normalizeEnabled,
  };
});
