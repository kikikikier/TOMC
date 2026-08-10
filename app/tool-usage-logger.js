(function attachToolUsageLogger(root) {
  const SAFE_STRING_KEYS = new Set([
    "id",
    "tool",
    "action",
    "status",
    "projectId",
    "clientId",
    "activeTool",
    "build",
    "objectId",
    "targetId",
    "objectKind",
    "targetKind",
    "operationType",
    "mode",
    "surface",
    "placement",
    "reason",
  ]);
  const SAFE_NUMBER_KEYS = new Set([
    "occurredAt",
    "durationMs",
    "latencyMs",
    "elapsedMs",
    "strokeCount",
    "pointCount",
    "glyphCount",
    "confidence",
    "confidencePct",
    "estimatedBytes",
    "templateCount",
    "selectedCount",
    "objectCount",
    "rowCount",
    "columnCount",
    "width",
    "height",
    "scale",
  ]);
  const SAFE_OBJECT_KEYS = new Set(["metrics", "viewport", "flags"]);
  const SAFE_LIST_KEYS = new Set(["objectIds", "targetIds", "selectedIds"]);
  const TEXT_LIKE_KEY = /(text|content|latex|formula|markdown|html|url|href|title|label|message|stack|source|body|raw|value|name)/i;
  const ENUM_CHARS = /[^A-Za-z0-9_.:-]+/g;
  const MAX_EVENT_LENGTH = 80;
  const MAX_ID_LENGTH = 96;
  const MAX_LIST_LENGTH = 20;

  function nowMs() {
    return Date.now();
  }

  function clampNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return undefined;
    return Math.round(number * 1000) / 1000;
  }

  function safeEnum(value, limit = MAX_EVENT_LENGTH) {
    const clean = String(value ?? "").trim().replace(ENUM_CHARS, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    return clean.slice(0, limit);
  }

  function safeIdList(value) {
    if (!Array.isArray(value)) return undefined;
    return value
      .slice(0, MAX_LIST_LENGTH)
      .map((item) => safeEnum(item, MAX_ID_LENGTH))
      .filter(Boolean);
  }

  function sanitizeNestedObject(input = {}) {
    if (!input || typeof input !== "object" || Array.isArray(input)) return {};
    const output = {};
    Object.entries(input).forEach(([key, value]) => {
      if (TEXT_LIKE_KEY.test(key)) return;
      const safeKey = safeEnum(key, 48);
      if (!safeKey) return;
      if (typeof value === "number") {
        const number = clampNumber(value);
        if (number !== undefined) output[safeKey] = number;
      } else if (typeof value === "boolean") {
        output[safeKey] = value;
      } else if (typeof value === "string" && value.length <= 80) {
        const clean = safeEnum(value, 80);
        if (clean) output[safeKey] = clean;
      }
    });
    return output;
  }

  function sanitizeToolUsagePayload(input = {}) {
    const payload = input && typeof input === "object" ? input : {};
    const output = {};
    Object.entries(payload).forEach(([key, value]) => {
      if (TEXT_LIKE_KEY.test(key)) return;
      if (SAFE_STRING_KEYS.has(key)) {
        const clean = safeEnum(value, key.endsWith("Id") ? MAX_ID_LENGTH : MAX_EVENT_LENGTH);
        if (clean) output[key] = clean;
        return;
      }
      if (SAFE_NUMBER_KEYS.has(key)) {
        const number = clampNumber(value);
        if (number !== undefined) output[key] = number;
        return;
      }
      if (SAFE_OBJECT_KEYS.has(key)) {
        const clean = sanitizeNestedObject(value);
        if (Object.keys(clean).length) output[key] = clean;
        return;
      }
      if (SAFE_LIST_KEYS.has(key)) {
        const clean = safeIdList(value);
        if (clean?.length) output[key] = clean;
      }
    });
    return output;
  }

  class ToolUsageLogger {
    constructor(options = {}) {
      this.endpoint = options.endpoint || "/api/tool-usage";
      this.fetchImpl = options.fetchImpl || root.fetch?.bind(root);
      this.beaconImpl = options.beaconImpl || root.navigator?.sendBeacon?.bind(root.navigator);
      this.getContext = typeof options.getContext === "function" ? options.getContext : () => ({});
      this.clock = typeof options.clock === "function" ? options.clock : nowMs;
      this.enabled = options.enabled !== false;
    }

    buildRecord(tool, action, payload = {}) {
      const occurredAt = this.clock();
      const context = this.getContext() || {};
      return sanitizeToolUsagePayload({
        id: `tu-${occurredAt.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        occurredAt,
        tool,
        action,
        status: "ok",
        ...context,
        ...payload,
      });
    }

    log(tool, action, payload = {}) {
      const record = this.buildRecord(tool, action, payload);
      if (!this.enabled || !this.endpoint) return record;
      const body = JSON.stringify(record);
      try {
        if (this.beaconImpl) {
          const blob = typeof Blob !== "undefined"
            ? new Blob([body], { type: "application/json" })
            : body;
          const sent = this.beaconImpl(this.endpoint, blob);
          if (sent) return record;
        }
        this.fetchImpl?.(this.endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
          keepalive: true,
        })?.catch?.(() => {});
      } catch {
        // Telemetry must never interrupt board work.
      }
      return record;
    }
  }

  function createToolUsageLogger(options = {}) {
    return new ToolUsageLogger(options);
  }

  const api = {
    ToolUsageLogger,
    createToolUsageLogger,
    sanitizeToolUsagePayload,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TomcToolUsageLogger = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
