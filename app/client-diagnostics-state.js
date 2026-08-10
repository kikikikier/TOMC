(function initClientDiagnosticsStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCClientDiagnosticsState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createClientDiagnosticsStateModule() {
  function createClientDiagnosticsState(options = {}) {
    const maxReports = Math.max(1, Number(options.maxReports) || 41);
    const dedupeMs = Math.max(0, Number(options.dedupeMs) || 10000);
    const maxLogEntries = Math.max(1, Number(options.maxLogEntries) || 120);
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const dedupe = new Map();
    let reportCount = 0;
    let loading = false;
    let log = [];

    function errorKey(payload = {}) {
      return `${payload.kind || ""}:${payload.message || ""}:${String(payload.stack || "").slice(0, 160)}`;
    }

    function bounded(entries) {
      return [...(Array.isArray(entries) ? entries : [])].slice(-maxLogEntries);
    }

    function appendLog(payload) {
      log.push({
        ...payload,
        receivedAt: payload.receivedAt || payload.occurredAt || Number(now()) || 0,
      });
      log = bounded(log);
    }

    function recordError(payload = {}, options = {}) {
      if (reportCount >= maxReports) {
        return { shouldSend: false, reason: "limit", payload, appended: false };
      }
      const key = errorKey(payload);
      const currentTime = Number(now()) || 0;
      const last = dedupe.get(key);
      if (dedupe.has(key) && currentTime - last < dedupeMs) {
        return { shouldSend: false, reason: "duplicate", payload, appended: false };
      }
      dedupe.set(key, currentTime);
      reportCount += 1;
      const appended = Boolean(options.appendToLog);
      if (appended) appendLog(payload);
      return { shouldSend: true, reason: "recorded", payload, appended };
    }

    function logEntries() {
      return [...log];
    }

    function replaceLog(entries) {
      log = bounded(entries);
    }

    function clearLog() {
      log = [];
    }

    function findLogEntry(id) {
      return log.find((item) => item?.id === id) || null;
    }

    function beginLoad() {
      if (loading) return false;
      loading = true;
      return true;
    }

    function finishLoad(entries) {
      replaceLog(entries);
      loading = false;
    }

    function failLoad() {
      clearLog();
      loading = false;
    }

    function isLoading() {
      return loading;
    }

    function snapshot() {
      return {
        reportCount,
        loading,
        log: logEntries(),
        dedupeSize: dedupe.size,
      };
    }

    return {
      recordError,
      logEntries,
      replaceLog,
      clearLog,
      findLogEntry,
      beginLoad,
      finishLoad,
      failLoad,
      isLoading,
      snapshot,
    };
  }

  return { createClientDiagnosticsState };
});
