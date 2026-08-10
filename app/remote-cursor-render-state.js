(function initRemoteCursorRenderStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRemoteCursorRenderState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRemoteCursorRenderStateModule() {
  function createRemoteCursorRenderState(options = {}) {
    const requestFrame = options.requestFrame;
    const cancelFrame = typeof options.cancelFrame === "function" ? options.cancelFrame : null;
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const createState = typeof options.createState === "function" ? options.createState : defaultCreateState;
    const appendSample = typeof options.appendSample === "function" ? options.appendSample : defaultAppendSample;
    const remoteView = typeof options.remoteView === "function" ? options.remoteView : defaultRemoteView;
    const animationActive = typeof options.animationActive === "function" ? options.animationActive : defaultAnimationActive;
    if (typeof requestFrame !== "function") {
      throw new Error("Remote Cursor Render State requires a requestFrame adapter");
    }

    const records = new Map();
    let animationFrame = null;

    function validCursor(cursor) {
      const x = Number(cursor?.x);
      const y = Number(cursor?.y);
      return Number.isFinite(x) && Number.isFinite(y);
    }

    function labelSignature(person = {}) {
      return `${person.avatar || ""}:${person.name || "Guest"}:${person.color || ""}`;
    }

    function renderRecord(record, timestamp, adapters = {}) {
      const view = remoteView(record, timestamp);
      if (typeof adapters.renderCursor === "function") adapters.renderCursor(record, view, timestamp);
      return view;
    }

    function scheduleAnimation(adapters = {}) {
      if (animationFrame !== null) return { scheduled: false, frame: animationFrame };
      if (!records.size) return { scheduled: false, frame: null, skippedEmpty: true };
      animationFrame = requestFrame((timestamp) => {
        animationFrame = null;
        let active = false;
        records.forEach((record) => {
          renderRecord(record, timestamp, adapters);
          if (animationActive(record, timestamp)) active = true;
        });
        if (active && records.size) scheduleAnimation(adapters);
      });
      return { scheduled: true, frame: animationFrame };
    }

    function syncPeople(people = [], adapters = {}) {
      const timestamp = now();
      const activeIds = new Set();
      let created = 0;
      let removed = 0;
      (Array.isArray(people) ? people : []).forEach((person) => {
        if (!person?.clientId || !validCursor(person.cursor)) return;
        const clientId = person.clientId;
        activeIds.add(clientId);
        let record = records.get(clientId);
        if (!record) {
          record = {
            ...createState(person.cursor, timestamp),
            clientId,
            element: typeof adapters.createCursorElement === "function" ? adapters.createCursorElement(person, clientId) : null,
            labelSignature: "",
          };
          records.set(clientId, record);
          created += 1;
        } else {
          appendSample(record, person.cursor, timestamp);
        }
        const signature = labelSignature(person);
        if (record.labelSignature !== signature) {
          record.labelSignature = signature;
          if (typeof adapters.applyIdentity === "function") adapters.applyIdentity(record, person, signature);
        }
        renderRecord(record, timestamp, adapters);
      });
      records.forEach((record, clientId) => {
        if (activeIds.has(clientId)) return;
        if (typeof adapters.removeCursor === "function") adapters.removeCursor(record);
        records.delete(clientId);
        removed += 1;
      });
      const schedule = scheduleAnimation(adapters);
      return { activeCount: records.size, created, removed, frame: schedule.frame };
    }

    function reset(adapters = {}) {
      if (animationFrame !== null) {
        const frame = animationFrame;
        animationFrame = null;
        if (cancelFrame) cancelFrame(frame);
      }
      records.forEach((record) => {
        if (typeof adapters.removeCursor === "function") adapters.removeCursor(record);
      });
      records.clear();
    }

    function record(clientId) {
      return records.get(clientId) || null;
    }

    function snapshot() {
      return { size: records.size, animationPending: animationFrame !== null, frame: animationFrame };
    }

    return {
      record,
      reset,
      scheduleAnimation,
      size: () => records.size,
      snapshot,
      syncPeople,
    };
  }

  function defaultCreateState(cursor, timestamp) {
    return {
      x: Number(cursor?.x) || 0,
      y: Number(cursor?.y) || 0,
      samples: [{ x: Number(cursor?.x) || 0, y: Number(cursor?.y) || 0, at: timestamp }],
      lastReceivedAt: timestamp,
    };
  }

  function defaultAppendSample(record, cursor, timestamp) {
    record.x = Number(cursor?.x) || 0;
    record.y = Number(cursor?.y) || 0;
    record.lastReceivedAt = timestamp;
    return true;
  }

  function defaultRemoteView(record) {
    return { x: Number(record?.x) || 0, y: Number(record?.y) || 0, opacity: 1 };
  }

  function defaultAnimationActive() {
    return false;
  }

  return { createRemoteCursorRenderState };
});
