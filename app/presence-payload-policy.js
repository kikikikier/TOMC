(function initPresencePayloadPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPresencePayloadPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPresencePayloadPolicyModule() {
  const PRESENCE_PATH = "/api/realtime/presence";

  function createPresencePayloadPolicy() {
    return {
      decidePublish,
      buildPayload,
      resolveInkDraft,
    };
  }

  function decidePublish(input = {}) {
    if (!input.projectApiAvailable) return { action: "skip", reason: "project-api-unavailable" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    if (input.isTemplate) return { action: "skip", reason: "template" };
    return {
      action: "publish",
      path: PRESENCE_PATH,
    };
  }

  function buildPayload(input = {}) {
    const extra = input.extra && typeof input.extra === "object" ? input.extra : {};
    const client = input.client || {};
    return {
      projectId: input.projectId,
      clientId: client.id,
      name: client.name || "Guest",
      avatar: client.avatar,
      color: client.color,
      cursor: input.cursor || null,
      selection: Array.isArray(input.selection) ? [...input.selection] : [],
      editing: input.editing || null,
      inkDraft: resolveInkDraft({
        extra,
        fallbackInkDraft: input.inkDraft,
      }),
      ...extra,
    };
  }

  function resolveInkDraft(input = {}) {
    const extra = input.extra && typeof input.extra === "object" ? input.extra : {};
    if (Object.prototype.hasOwnProperty.call(extra, "inkDraft")) return extra.inkDraft;
    return input.fallbackInkDraft || null;
  }

  return {
    createPresencePayloadPolicy,
    decidePublish,
    buildPayload,
    resolveInkDraft,
  };
});
