(function initProjectAvailabilityStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectAvailabilityState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectAvailabilityStateModule() {
  function createProjectAvailabilityState(options = {}) {
    let projectApiAvailable = Boolean(options.projectApiAvailable);
    let loadingDepth = Math.max(0, Number.isFinite(Number(options.loadingDepth)) ? Math.floor(Number(options.loadingDepth)) : 0);

    function read() {
      return {
        projectApiAvailable,
        loadingProject: loadingDepth > 0,
        loadingDepth,
      };
    }

    function isProjectApiAvailable() {
      return projectApiAvailable;
    }

    function isLoadingProject() {
      return loadingDepth > 0;
    }

    function setProjectApiAvailable(value) {
      projectApiAvailable = Boolean(value);
      return read();
    }

    function markOffline() {
      projectApiAvailable = false;
      loadingDepth = 0;
      return read();
    }

    function beginLoading() {
      loadingDepth += 1;
      return read();
    }

    function finishLoading() {
      loadingDepth = Math.max(0, loadingDepth - 1);
      return read();
    }

    function resetLoading() {
      loadingDepth = 0;
      return read();
    }

    return {
      read,
      isProjectApiAvailable,
      isLoadingProject,
      setProjectApiAvailable,
      markOffline,
      beginLoading,
      finishLoading,
      resetLoading,
    };
  }

  return {
    createProjectAvailabilityState,
  };
});
