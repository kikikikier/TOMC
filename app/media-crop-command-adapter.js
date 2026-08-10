(function initMediaCropCommandAdapterModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCMediaCropCommandAdapter = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createMediaCropCommandAdapterModule(root) {
  function noop() {}

  function createMediaCropCommandAdapter(config = {}) {
    const overlay = config.overlay || null;
    const resetButton = config.resetButton || null;
    const targetWindow = config.window || root.window || null;
    const escapeCss = typeof config.escapeCss === "function"
      ? config.escapeCss
      : (value) => root.CSS?.escape ? root.CSS.escape(value) : String(value);

    function addListener(removers, target, type, listener, options) {
      if (!target?.addEventListener) return;
      target.addEventListener(type, listener, options);
      removers.push(() => target.removeEventListener?.(type, listener, options));
    }

    function bindCommands(callbacks = {}) {
      const removers = [];
      const onStartResize = callbacks.onStartResize || noop;
      const onResetCrop = callbacks.onResetCrop || noop;
      const onMoveResize = callbacks.onMoveResize || noop;
      const onMoveCropPan = callbacks.onMoveCropPan || noop;
      const onEndResize = callbacks.onEndResize || noop;
      const onEndCropPan = callbacks.onEndCropPan || noop;

      overlay?.querySelectorAll?.(".crop-handle")?.forEach((handle) => {
        addListener(removers, handle, "pointerdown", onStartResize);
      });

      addListener(removers, resetButton, "click", (event) => {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        onResetCrop(event);
      });

      addListener(removers, targetWindow, "pointermove", (event) => {
        onMoveResize(event);
        onMoveCropPan(event);
      });
      addListener(removers, targetWindow, "pointerup", (event) => {
        onEndResize(event);
        onEndCropPan(event);
      });
      addListener(removers, targetWindow, "pointercancel", (event) => {
        onEndResize(event);
        onEndCropPan(event);
      });

      return function disposeMediaCropCommandBindings() {
        removers.splice(0).forEach((remove) => remove());
      };
    }

    function shouldExitCropMode(event, cropState) {
      if (!cropState) return false;
      const target = event?.target;
      if (!target?.closest) return true;
      if (target.closest("#cropOverlay")) return false;
      const nodeId = cropState.nodeId;
      if (nodeId && target.closest(`[data-node-id="${escapeCss(nodeId)}"]`)) return false;
      return true;
    }

    return {
      bindCommands,
      shouldExitCropMode,
    };
  }

  return { createMediaCropCommandAdapter };
});
