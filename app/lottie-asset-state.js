(function initLottieAssetStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCLottieAssetState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createLottieAssetStateModule() {
  const DEFAULT_INITIAL_MIN_MS = 2500;
  const DEFAULT_INITIAL_MAX_MS = 9500;
  const DEFAULT_REPEAT_MIN_MS = 8000;
  const DEFAULT_REPEAT_MAX_MS = 26000;

  function normalizedTimerAdapter(name, adapter, fallback) {
    if (typeof adapter === "function") return adapter;
    if (typeof fallback === "function") return fallback;
    throw new Error(`Lottie Asset State requires ${name} adapter`);
  }

  function normalizedRandom(random) {
    if (typeof random !== "function") return Math.random;
    return () => {
      const value = Number(random());
      if (!Number.isFinite(value)) return 0;
      return Math.min(1, Math.max(0, value));
    };
  }

  function normalizedDelay(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  }

  function cacheForGroup(caches, group) {
    const key = String(group || "default");
    if (!caches.has(key)) caches.set(key, new Map());
    return caches.get(key);
  }

  function createLottieAssetState(options = {}) {
    const AbortControllerAdapter = options.AbortController;
    if (typeof AbortControllerAdapter !== "function") {
      throw new Error("Lottie Asset State requires AbortController adapter");
    }
    const setTimer = normalizedTimerAdapter("setTimeout", options.setTimeout, typeof setTimeout === "function" ? setTimeout : null);
    const clearTimer = normalizedTimerAdapter("clearTimeout", options.clearTimeout, typeof clearTimeout === "function" ? clearTimeout : null);
    const random = normalizedRandom(options.random);
    const initialMinMs = normalizedDelay(options.initialMinMs, DEFAULT_INITIAL_MIN_MS);
    const initialMaxMs = Math.max(initialMinMs, normalizedDelay(options.initialMaxMs, DEFAULT_INITIAL_MAX_MS));
    const repeatMinMs = normalizedDelay(options.repeatMinMs, DEFAULT_REPEAT_MIN_MS);
    const repeatMaxMs = Math.max(repeatMinMs, normalizedDelay(options.repeatMaxMs, DEFAULT_REPEAT_MAX_MS));
    const caches = new Map();
    const requests = new Map();
    let logoTimer = null;
    let libraryLoading = false;

    function beginLibraryLoad(input = {}) {
      if (input.hasLibrary || libraryLoading) return false;
      libraryLoading = true;
      return true;
    }

    function finishLibraryLoad() {
      libraryLoading = false;
    }

    function clearLogoSchedule() {
      if (logoTimer === null) return false;
      const activeTimer = logoTimer;
      logoTimer = null;
      clearTimer(activeTimer);
      return true;
    }

    function scheduleLogo(input = {}) {
      clearLogoSchedule();
      const min = input.initial ? initialMinMs : repeatMinMs;
      const max = input.initial ? initialMaxMs : repeatMaxMs;
      const delay = Math.round(min + random() * (max - min));
      logoTimer = setTimer(() => {
        logoTimer = null;
        if (typeof input.callback === "function") input.callback();
      }, delay);
      return { scheduled: true, timerId: logoTimer, delay };
    }

    function beginRequest(group) {
      const key = String(group || "default");
      const previous = requests.get(key);
      previous?.abort?.();
      const controller = new AbortControllerAdapter();
      requests.set(key, controller);
      return { group: key, controller, signal: controller.signal };
    }

    function abortRequest(group) {
      const key = String(group || "default");
      const current = requests.get(key);
      if (!current) return false;
      current.abort();
      requests.delete(key);
      return true;
    }

    function finishRequest(group, controller) {
      const key = String(group || "default");
      const current = requests.get(key);
      if (!current || current !== controller) return false;
      requests.delete(key);
      return true;
    }

    function abortAll() {
      let aborted = 0;
      requests.forEach((controller) => {
        controller.abort();
        aborted += 1;
      });
      requests.clear();
      return aborted;
    }

    function cachedData(group, path) {
      const cache = cacheForGroup(caches, group);
      return cache.has(path) ? cache.get(path) : null;
    }

    function storeData(group, path, data) {
      cacheForGroup(caches, group).set(path, data);
      return data;
    }

    function pickRandom(items) {
      if (!Array.isArray(items) || items.length === 0) return null;
      const index = Math.min(items.length - 1, Math.floor(random() * items.length));
      return items[index];
    }

    function snapshot() {
      return {
        libraryLoading,
        hasLogoTimer: logoTimer !== null,
        logoCacheSize: cacheForGroup(caches, "logo").size,
        tomiCacheSize: cacheForGroup(caches, "tomi").size,
        activeRequestGroups: Array.from(requests.keys()).sort(),
        initialMinMs,
        initialMaxMs,
        repeatMinMs,
        repeatMaxMs,
      };
    }

    return {
      beginLibraryLoad,
      finishLibraryLoad,
      scheduleLogo,
      clearLogoSchedule,
      beginRequest,
      finishRequest,
      abortRequest,
      abortAll,
      cachedData,
      storeData,
      pickRandom,
      snapshot,
    };
  }

  return { createLottieAssetState };
});
