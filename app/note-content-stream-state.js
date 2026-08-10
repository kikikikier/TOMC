(function initNoteContentStreamStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCNoteContentStreamState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createNoteContentStreamStateModule() {
  function normalizeObjectId(objectId) {
    return String(objectId || "").trim();
  }

  function createNoteContentStreamState(options = {}) {
    const delayMs = Math.max(0, Number(options.delayMs) || 180);
    const setTimer = typeof options.setTimer === "function"
      ? options.setTimer
      : (callback, delay) => setTimeout(callback, delay);
    const clearTimer = typeof options.clearTimer === "function"
      ? options.clearTimer
      : (timer) => clearTimeout(timer);
    const onOperation = typeof options.onOperation === "function" ? options.onOperation : null;
    const timers = new Map();
    const values = new Map();
    const lastSent = new Map();

    function operationFor(objectId, nextContent) {
      return {
        type: "object.content.update",
        objectId,
        nextContent,
        stream: true,
      };
    }

    function schedule(objectId, nextContent) {
      const id = normalizeObjectId(objectId);
      if (!id) return false;
      values.set(id, String(nextContent ?? ""));
      if (timers.has(id)) {
        clearTimer(timers.get(id));
      }
      const timer = setTimer(() => {
        timers.delete(id);
        flush(id);
      }, delayMs);
      timers.set(id, timer);
      return true;
    }

    function flush(objectId) {
      const id = normalizeObjectId(objectId);
      if (!id || !values.has(id)) return null;
      if (timers.has(id)) {
        clearTimer(timers.get(id));
        timers.delete(id);
      }
      const nextContent = values.get(id);
      values.delete(id);
      if (lastSent.get(id) === nextContent) return null;
      lastSent.set(id, nextContent);
      const operation = operationFor(id, nextContent);
      onOperation?.(operation);
      return operation;
    }

    function cancel(objectId) {
      const id = normalizeObjectId(objectId);
      if (!id) return false;
      if (timers.has(id)) {
        clearTimer(timers.get(id));
        timers.delete(id);
      }
      const hadValue = values.delete(id);
      return hadValue;
    }

    function clear() {
      timers.forEach((timer) => clearTimer(timer));
      timers.clear();
      values.clear();
      lastSent.clear();
    }

    function snapshot() {
      return {
        pendingIds: [...values.keys()],
        timerIds: [...timers.keys()],
        lastSent: [...lastSent.entries()],
      };
    }

    return {
      schedule,
      flush,
      cancel,
      clear,
      snapshot,
    };
  }

  return { createNoteContentStreamState };
});
