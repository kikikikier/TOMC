(function initRealtimeConnectionStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRealtimeConnectionState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRealtimeConnectionStateModule() {
  function connectionReadyState(connection) {
    const value = Number(connection?.readyState);
    return Number.isFinite(value) ? value : null;
  }

  function connectionUrl(connection) {
    return typeof connection?.url === "string" ? connection.url : "";
  }

  function isValidConnection(connection) {
    return Boolean(connection && typeof connection.addEventListener === "function" && typeof connection.close === "function");
  }

  function closeConnection(connection) {
    if (!connection || typeof connection.close !== "function") return false;
    try {
      connection.close();
      return true;
    } catch {
      return false;
    }
  }

  function createRealtimeConnectionState() {
    let activeConnection = null;

    function snapshot() {
      return {
        hasConnection: Boolean(activeConnection),
        readyState: connectionReadyState(activeConnection),
        url: connectionUrl(activeConnection),
      };
    }

    function active() {
      return activeConnection;
    }

    function open(connection) {
      if (!isValidConnection(connection)) {
        return { action: "skip", reason: "invalid-connection", snapshot: snapshot() };
      }
      let previousClosed = false;
      if (activeConnection && activeConnection !== connection) {
        previousClosed = closeConnection(activeConnection);
      }
      activeConnection = connection;
      return {
        action: "opened",
        connection,
        previousClosed,
        snapshot: snapshot(),
      };
    }

    function closeActive() {
      if (!activeConnection) {
        return { action: "skip", reason: "missing-connection", snapshot: snapshot() };
      }
      const connection = activeConnection;
      activeConnection = null;
      closeConnection(connection);
      return { action: "closed", snapshot: snapshot() };
    }

    function isOpen(options = {}) {
      if (!activeConnection) return false;
      const closedState = Number.isFinite(Number(options.closedState)) ? Number(options.closedState) : 2;
      const readyState = connectionReadyState(activeConnection);
      if (readyState === null) return true;
      return readyState !== closedState;
    }

    return {
      snapshot,
      active,
      open,
      closeActive,
      isOpen,
    };
  }

  return { createRealtimeConnectionState };
});
