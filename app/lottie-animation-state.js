(function initLottieAnimationStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCLottieAnimationState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createLottieAnimationStateModule() {
  function normalizeKey(key) {
    const normalized = String(key || "").trim();
    if (!normalized) throw new Error("Lottie Animation State requires an animation key");
    return normalized;
  }

  function shouldDestroy(options) {
    return !options || options.destroy !== false;
  }

  function destroyAnimation(animation) {
    if (!animation || typeof animation.destroy !== "function") return false;
    animation.destroy();
    return true;
  }

  function createLottieAnimationState() {
    const animations = new Map();
    let destroyedCount = 0;
    let replacedCount = 0;

    function current(key) {
      const normalized = normalizeKey(key);
      return animations.get(normalized) || null;
    }

    function has(key) {
      return current(key) !== null;
    }

    function set(key, animation, options = {}) {
      const normalized = normalizeKey(key);
      if (!animation) {
        const clearResult = clear(normalized, options);
        return { key: normalized, animation: null, replaced: false, cleared: clearResult.cleared };
      }

      const previous = animations.get(normalized) || null;
      const replaced = Boolean(previous && previous !== animation);
      if (replaced && shouldDestroy(options) && destroyAnimation(previous)) destroyedCount += 1;
      if (replaced) replacedCount += 1;
      animations.set(normalized, animation);
      return { key: normalized, animation, replaced, cleared: false };
    }

    function clear(key, options = {}) {
      const normalized = normalizeKey(key);
      const previous = animations.get(normalized) || null;
      if (!previous) return { key: normalized, animation: null, cleared: false };
      animations.delete(normalized);
      if (shouldDestroy(options) && destroyAnimation(previous)) destroyedCount += 1;
      return { key: normalized, animation: previous, cleared: true };
    }

    function clearAll(options = {}) {
      let cleared = 0;
      Array.from(animations.keys()).forEach((key) => {
        if (clear(key, options).cleared) cleared += 1;
      });
      return { cleared };
    }

    function snapshot() {
      return {
        activeKeys: Array.from(animations.keys()).sort(),
        animationCount: animations.size,
        destroyedCount,
        replacedCount,
      };
    }

    return {
      current,
      has,
      set,
      clear,
      clearAll,
      snapshot,
    };
  }

  return { createLottieAnimationState };
});
