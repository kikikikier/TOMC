(function initRealtimeConnectionPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRealtimeConnectionPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRealtimeConnectionPolicyModule() {
  const RECONNECT_STATUS = "Realtime reconnecting";

  function createRealtimeConnectionPolicy() {
    return {
      decideStart,
      decideStop,
      buildStreamUrl,
      withShareId,
      shareQuery,
    };
  }

  function decideStart(input = {}) {
    if (!input.projectApiAvailable) return { action: "skip", reason: "api-unavailable" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    if (input.isTemplate) return { action: "skip", reason: "template" };
    if (!input.eventSourceAvailable) return { action: "skip", reason: "eventsource-unavailable" };
    return {
      action: "connect",
      url: buildStreamUrl({
        projectId: input.currentProjectId,
        clientId: input.clientId,
        shareId: input.shareId,
      }),
      errorStatus: RECONNECT_STATUS,
    };
  }

  function decideStop(input = {}) {
    if (input.notify === false) return { action: "skip", reason: "notify-disabled" };
    if (!input.projectApiAvailable) return { action: "skip", reason: "api-unavailable" };
    if (!input.currentProjectId) return { action: "skip", reason: "missing-project" };
    return {
      action: "post-leave",
      path: "/api/realtime/leave",
      body: {
        projectId: input.currentProjectId,
        clientId: input.clientId,
      },
    };
  }

  function buildStreamUrl(input = {}) {
    const projectId = encodeURIComponent(input.projectId || "");
    const clientId = encodeURIComponent(input.clientId || "");
    return `/api/realtime?projectId=${projectId}&clientId=${clientId}${shareQuery(input.shareId)}`;
  }

  function withShareId(body = {}, shareId = "") {
    return shareId ? { ...body, shareId } : body;
  }

  function shareQuery(shareId = "") {
    return shareId ? `&shareId=${encodeURIComponent(shareId)}` : "";
  }

  return {
    createRealtimeConnectionPolicy,
    decideStart,
    decideStop,
    buildStreamUrl,
    withShareId,
    shareQuery,
  };
});
