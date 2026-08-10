(function initPresencePublishStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPresencePublishState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPresencePublishStateModule() {
  function createPresencePublishState(options = {}) {
    const cursorMovedEnough = typeof options.cursorMovedEnough === "function"
      ? options.cursorMovedEnough
      : defaultCursorMovedEnough;
    const shouldPublishPresence = typeof options.shouldPublishPresence === "function"
      ? options.shouldPublishPresence
      : defaultShouldPublishPresence;
    let lastSent = 0;
    let lastCursorSent = 0;
    let lastSignature = "";
    let lastPointer = null;

    function semanticSignature(payload = {}) {
      return JSON.stringify({
        selection: payload.selection || [],
        editing: payload.editing || "",
        ink: payload.inkDraft ? "active" : "",
        ping: payload.ping?.id || "",
        name: payload.name || "",
        avatar: payload.avatar || "",
        color: payload.color || "",
      });
    }

    function planPublish(input = {}) {
      const payload = input.payload || {};
      const pointer = input.pointer || null;
      const now = Number(input.now) || 0;
      const signature = semanticSignature(payload);
      const cursorMoved = cursorMovedEnough(pointer, lastPointer);
      const shouldSend = shouldPublishPresence({
        force: Boolean(input.force),
        now,
        lastSent,
        lastCursorSent,
        signature,
        lastSignature,
        cursorMoved,
      });
      if (!shouldSend) {
        return { shouldSend: false, signature, cursorMoved };
      }
      lastSent = now;
      lastSignature = signature;
      if (pointer) {
        if (cursorMoved || !lastPointer) lastCursorSent = now;
        lastPointer = { ...pointer };
      }
      return { shouldSend: true, signature, cursorMoved };
    }

    function reset() {
      lastSent = 0;
      lastCursorSent = 0;
      lastSignature = "";
      lastPointer = null;
    }

    function snapshot() {
      return {
        lastSent,
        lastCursorSent,
        lastSignature,
        lastPointer: lastPointer ? { ...lastPointer } : null,
      };
    }

    return {
      semanticSignature,
      planPublish,
      reset,
      snapshot,
    };
  }

  function defaultCursorMovedEnough(current, previous) {
    if (!current) return false;
    if (!previous) return true;
    const x = Number(current.x) || 0;
    const y = Number(current.y) || 0;
    const previousX = Number(previous.x) || 0;
    const previousY = Number(previous.y) || 0;
    return Math.hypot(x - previousX, y - previousY) > 0;
  }

  function defaultShouldPublishPresence(input = {}) {
    return Boolean(input.force || !input.lastSent || input.signature !== input.lastSignature || input.cursorMoved);
  }

  return {
    createPresencePublishState,
  };
});
