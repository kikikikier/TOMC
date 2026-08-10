(function initLazyFeaturePackStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCLazyFeaturePackState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createLazyFeaturePackStateModule() {
  function createLazyFeaturePackState(options = {}) {
    const createScript = typeof options.createScript === "function"
      ? options.createScript
      : (src) => {
          const script = document.createElement("script");
          script.src = src;
          return script;
        };
    const appendScript = typeof options.appendScript === "function"
      ? options.appendScript
      : (script) => document.head.appendChild(script);
    const requestIdle = typeof options.requestIdle === "function" ? options.requestIdle : null;
    const cancelIdle = typeof options.cancelIdle === "function" ? options.cancelIdle : null;
    const setTimer = typeof options.setTimer === "function" ? options.setTimer : (callback, delay) => setTimeout(callback, delay);
    const clearTimer = typeof options.clearTimer === "function" ? options.clearTimer : (timer) => clearTimeout(timer);
    const promises = new Map();
    const idleTasks = new Map();

    function remember(key, promise, clearOnError = true) {
      promises.set(key, promise);
      promise.catch(() => {
        if (clearOnError && promises.get(key) === promise) promises.delete(key);
      });
      return promise;
    }

    function loadScriptOnce(key, config = {}) {
      const current = typeof config.getLoaded === "function" ? config.getLoaded() : null;
      if (current) return Promise.resolve(current);
      if (promises.has(key)) return promises.get(key);
      const promise = new Promise((resolve, reject) => {
        const script = createScript(config.src, key);
        script.async = true;
        script.addEventListener("load", () => {
          const value = typeof config.getLoaded === "function" ? config.getLoaded() : null;
          if (typeof config.onLoaded === "function") config.onLoaded(value);
          resolve(value);
        });
        script.addEventListener("error", () => {
          reject(new Error(config.errorMessage || `Could not load ${key}`));
        });
        appendScript(script, key);
      });
      return remember(key, promise);
    }

    function runOnce(key, runner, config = {}) {
      if (promises.has(key)) return promises.get(key);
      const promise = Promise.resolve()
        .then(() => runner())
        .catch((error) => {
          if (promises.get(key) === promise) promises.delete(key);
          if (typeof config.onError === "function") return config.onError(error);
          throw error;
        });
      return remember(key, promise, false);
    }

    function reset(key) {
      promises.delete(key);
    }

    function scheduleIdle(key, callback, config = {}) {
      if (idleTasks.has(key)) return false;
      const run = () => {
        idleTasks.delete(key);
        callback();
      };
      if (requestIdle) {
        const handle = requestIdle(run, { timeout: config.timeoutMs });
        idleTasks.set(key, { type: "idle", handle });
        return true;
      }
      const handle = setTimer(run, config.fallbackDelayMs || 0);
      idleTasks.set(key, { type: "timer", handle });
      return true;
    }

    function cancelIdleTask(key) {
      const task = idleTasks.get(key);
      if (!task) return false;
      idleTasks.delete(key);
      if (task.type === "idle" && cancelIdle) {
        cancelIdle(task.handle);
      } else if (task.type === "timer") {
        clearTimer(task.handle);
      }
      return true;
    }

    function snapshot() {
      return {
        promiseKeys: Array.from(promises.keys()).sort(),
        idleKeys: Array.from(idleTasks.keys()).sort(),
      };
    }

    return {
      loadScriptOnce,
      runOnce,
      reset,
      scheduleIdle,
      cancelIdleTask,
      snapshot,
    };
  }

  return { createLazyFeaturePackState };
});
