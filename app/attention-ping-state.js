(function initAttentionPingStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCAttentionPingState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createAttentionPingStateModule() {
  function createAttentionPingState(options = {}) {
    const requestFrame = options.requestFrame;
    const cancelFrame = typeof options.cancelFrame === "function" ? options.cancelFrame : null;
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const ttlMs = positiveNumber(options.ttlMs, 2800);
    const seenLimit = positiveNumber(options.seenLimit, 200);
    const seenRetain = Math.min(seenLimit, positiveNumber(options.seenRetain, 160));
    if (typeof requestFrame !== "function") {
      throw new Error("Attention Ping State requires a requestFrame adapter");
    }

    const records = new Map();
    const seenIds = new Set();
    let animationFrame = null;

    function trimSeenIds() {
      if (seenIds.size <= seenLimit) return;
      const removeCount = Math.max(0, seenIds.size - seenRetain);
      Array.from(seenIds).slice(0, removeCount).forEach((id) => seenIds.delete(id));
    }

    function render(adapters = {}) {
      if (typeof adapters.renderPings === "function") adapters.renderPings(Array.from(records.values()));
    }

    function removeRecord(record, adapters = {}) {
      if (typeof adapters.removeElement === "function") adapters.removeElement(record);
    }

    function pruneExpired(timestamp, adapters = {}) {
      let removed = 0;
      records.forEach((record, id) => {
        if (Number(record.expiresAt || 0) > timestamp) return;
        removeRecord(record, adapters);
        records.delete(id);
        removed += 1;
      });
      return removed;
    }

    function scheduleCleanup(adapters = {}) {
      if (animationFrame !== null) return { scheduled: false, frame: animationFrame };
      if (!records.size) return { scheduled: false, frame: null, skippedEmpty: true };
      animationFrame = requestFrame(() => {
        animationFrame = null;
        const timestamp = now();
        pruneExpired(timestamp, adapters);
        render(adapters);
        if (records.size) scheduleCleanup(adapters);
      });
      return { scheduled: true, frame: animationFrame };
    }

    function showPing(rawPing, person = {}, optionsArg = {}, adapters = {}) {
      const id = String(rawPing?.id || "").trim();
      const x = Number(rawPing?.x);
      const y = Number(rawPing?.y);
      if (!id || !Number.isFinite(x) || !Number.isFinite(y)) return { accepted: false, reason: "invalid" };
      if (!optionsArg.local && seenIds.has(id) && !records.has(id)) return { accepted: false, reason: "seen", id };

      const timestamp = now();
      const createdAt = Number(rawPing.createdAt || timestamp);
      const rawExpiresAt = Number(rawPing.expiresAt || createdAt + ttlMs);
      const expiresAt = Math.min(rawExpiresAt, timestamp + ttlMs);
      if (expiresAt <= timestamp) return { accepted: false, reason: "expired", id };

      seenIds.add(id);
      trimSeenIds();

      let created = false;
      let record = records.get(id);
      if (!record) {
        record = {
          id,
          element: typeof adapters.createElement === "function" ? adapters.createElement({ id }) : null,
        };
        records.set(id, record);
        created = true;
      }

      record.x = x;
      record.y = y;
      record.createdAt = Number.isFinite(createdAt) ? createdAt : timestamp;
      record.expiresAt = expiresAt;
      record.rawPing = rawPing;
      record.person = person;

      if (typeof adapters.applyPing === "function") adapters.applyPing(record, person, optionsArg);
      render(adapters);
      const schedule = scheduleCleanup(adapters);
      return { accepted: true, id, created, activeCount: records.size, frame: schedule.frame };
    }

    function reset(adapters = {}) {
      if (animationFrame !== null) {
        const frame = animationFrame;
        animationFrame = null;
        if (cancelFrame) cancelFrame(frame);
      }
      records.forEach((record) => removeRecord(record, adapters));
      records.clear();
    }

    function record(id) {
      return records.get(id) || null;
    }

    function snapshot() {
      return { size: records.size, seenSize: seenIds.size, animationPending: animationFrame !== null, frame: animationFrame };
    }

    return {
      record,
      records: () => Array.from(records.values()),
      reset,
      scheduleCleanup,
      seenIds: () => Array.from(seenIds),
      showPing,
      size: () => records.size,
      snapshot,
    };
  }

  function positiveNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : fallback;
  }

  return { createAttentionPingState };
});
