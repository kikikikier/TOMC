(function initStartupRecoveryStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCStartupRecoveryState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createStartupRecoveryStateModule() {
  const KEY_PREFIX = "tomc-startup-recovery:";

  function storageGet(storage, key) {
    try {
      if (storage?.getItem) return storage.getItem(key);
      if (storage?.get) return storage.get(key);
    } catch {}
    return null;
  }

  function storageSet(storage, key, value) {
    try {
      if (storage?.setItem) {
        storage.setItem(key, value);
        return;
      }
      if (storage?.set) storage.set(key, value);
    } catch {}
  }

  function isRecoverableStartup(input = {}) {
    const kind = String(input.kind || "").toLowerCase();
    const message = String(input.message || "").toLowerCase();
    if (kind === "startup-hung") return true;
    if (message.includes("must load before app.js")) return true;
    if (message.includes("startup watchdog")) return true;
    if (kind.includes("startup") && message.includes("failed to load")) return true;
    return false;
  }

  function createRecoveryUrl(href, timestamp) {
    try {
      const base = window.location && window.location.origin ? window.location.origin : "http://127.0.0.1/";
      const url = new URL(String(href || ""), base);
      url.searchParams.set("startupRecover", "1");
      url.searchParams.set("startupBust", String(timestamp));
      return url.toString();
    } catch {
      const separator = String(href || "").includes("?") ? "&" : "?";
      return `${href || "/"}${separator}startupRecover=1&startupBust=${timestamp}`;
    }
  }

  function createPluginSafeStorage(storage) {
    return storage || (typeof sessionStorage !== "undefined" ? sessionStorage : null);
  }

  function createPluginSafeLocation(locationLike) {
    return locationLike || (typeof location !== "undefined" ? location : { href: "/" });
  }

  function createStartupRecoveryState(options = {}) {
    const storage = createPluginSafeStorage(options.storage);
    const locationLike = createPluginSafeLocation(options.location);
    const now = typeof options.now === "function" ? options.now : () => Date.now();

    function recoveryDecision(input = {}) {
      const build = String(input.build || "unknown");
      const key = `${KEY_PREFIX}${build}`;
      if (!isRecoverableStartup(input)) return { action: "none", reason: "not-recoverable", key };
      if (storageGet(storage, key)) return { action: "none", reason: "already-attempted", key };
      const timestamp = now();
      return {
        action: "reload",
        key,
        reason: String(input.kind || "startup"),
        url: createRecoveryUrl(input.href || locationLike.href || "/", timestamp),
      };
    }

    function markRecoveryAttempt(decision = {}) {
      if (!decision.key) return false;
      storageSet(storage, decision.key, String(now()));
      return true;
    }

    return {
      markRecoveryAttempt,
      recoveryDecision,
    };
  }

  return {
    createStartupRecoveryState,
    isRecoverableStartup,
  };
});
