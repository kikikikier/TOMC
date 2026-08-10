(function initProjectSaveStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectSaveState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectSaveStateModule() {
  function normalizeSource(source) {
    return typeof source === "string" ? source : "";
  }

  function normalizeUpdatedAt(updatedAt, fallback = 0) {
    const value = Number(updatedAt);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  function createProjectSaveState() {
    let saveInFlight = false;
    let saveAgain = false;
    let lastSavedSource = "";
    let lastRemoteUpdatedAt = 0;

    function savedSource() {
      return lastSavedSource;
    }

    function remoteUpdatedAt() {
      return lastRemoteUpdatedAt;
    }

    function snapshot() {
      return {
        saveInFlight,
        saveAgain,
        lastSavedSource,
        lastRemoteUpdatedAt,
      };
    }

    function markSaved(source = "", updatedAt = lastRemoteUpdatedAt) {
      lastSavedSource = normalizeSource(source);
      lastRemoteUpdatedAt = normalizeUpdatedAt(updatedAt, 0);
      saveAgain = false;
    }

    function markRemoteUpdatedAt(updatedAt) {
      const nextUpdatedAt = normalizeUpdatedAt(updatedAt, lastRemoteUpdatedAt);
      lastRemoteUpdatedAt = Math.max(lastRemoteUpdatedAt, nextUpdatedAt);
      return lastRemoteUpdatedAt;
    }

    function isSaved(source) {
      return normalizeSource(source) === lastSavedSource;
    }

    function hasUnsavedSource(source) {
      return !isSaved(source);
    }

    function isRemoteNewer(updatedAt) {
      return normalizeUpdatedAt(updatedAt, 0) > lastRemoteUpdatedAt;
    }

    function beginSave() {
      if (saveInFlight) return false;
      saveInFlight = true;
      return true;
    }

    function hasSaveInFlight() {
      return saveInFlight;
    }

    function requestSaveAgain() {
      saveAgain = true;
    }

    function consumeDeferredSave(currentSource = lastSavedSource) {
      const shouldSave = saveAgain || hasUnsavedSource(currentSource);
      saveAgain = false;
      return shouldSave;
    }

    function finishSave(currentSource = lastSavedSource) {
      saveInFlight = false;
      return consumeDeferredSave(currentSource);
    }

    return {
      savedSource,
      remoteUpdatedAt,
      snapshot,
      markSaved,
      markRemoteUpdatedAt,
      isSaved,
      hasUnsavedSource,
      isRemoteNewer,
      beginSave,
      hasSaveInFlight,
      requestSaveAgain,
      consumeDeferredSave,
      finishSave,
    };
  }

  return { createProjectSaveState };
});
