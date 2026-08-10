(function initConnectorInteractionAdapterModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCConnectorInteractionAdapter = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createConnectorInteractionAdapterModule() {
  function noop() {}

  function createConnectorInteractionAdapter(config = {}) {
    const isShiftSelectModifier = typeof config.isShiftSelectModifier === "function"
      ? config.isShiftSelectModifier
      : (event) => Boolean(event?.shiftKey);
    const shouldHandleArrowEvent = typeof config.shouldHandleArrowEvent === "function"
      ? config.shouldHandleArrowEvent
      : () => true;
    const selectArrow = typeof config.selectArrow === "function" ? config.selectArrow : noop;
    const toggleArrowSelection = typeof config.toggleArrowSelection === "function" ? config.toggleArrowSelection : noop;
    const editArrowLabel = typeof config.editArrowLabel === "function" ? config.editArrowLabel : noop;

    function stopConnectorEvent(event) {
      event?.stopPropagation?.();
    }

    function handlePointerDown(arrow, event) {
      if (!shouldHandleArrowEvent(arrow, event, "pointerdown")) {
        return { handled: false, adapterId: "connector-interaction" };
      }
      stopConnectorEvent(event);
      if (isShiftSelectModifier(event)) toggleArrowSelection(arrow?.id);
      else selectArrow(arrow?.id, { focusBoard: true });
      return { handled: true, adapterId: "connector-interaction", action: isShiftSelectModifier(event) ? "toggle" : "select" };
    }

    function handleDoubleClick(arrow, event) {
      if (!shouldHandleArrowEvent(arrow, event, "dblclick")) {
        return { handled: false, adapterId: "connector-interaction" };
      }
      stopConnectorEvent(event);
      editArrowLabel(arrow, event);
      return { handled: true, adapterId: "connector-interaction", action: "edit-label" };
    }

    function renderCallbacks() {
      return {
        onPointerDown: handlePointerDown,
        onDoubleClick: handleDoubleClick,
      };
    }

    return {
      handleDoubleClick,
      handlePointerDown,
      renderCallbacks,
    };
  }

  return { createConnectorInteractionAdapter };
});
