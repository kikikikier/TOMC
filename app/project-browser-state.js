(function initProjectBrowserStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectBrowserState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectBrowserStateModule() {
  function createProjectBrowserState() {
    let state = {
      query: "",
      activeFolderId: "all",
      dialog: null,
      draggedProjectId: "",
    };

    function read() {
      return {
        ...state,
        dialog: state.dialog ? { ...state.dialog } : null,
      };
    }

    function setQuery(query) {
      state = {
        ...state,
        query: String(query || ""),
      };
      return read();
    }

    function clearQuery() {
      return setQuery("");
    }

    function setActiveFolder(folderId) {
      state = {
        ...state,
        activeFolderId: normalizeFolderId(folderId),
      };
      return read();
    }

    function clearActiveFolderIf(folderId, fallbackFolderId = "workspace") {
      if (state.activeFolderId !== normalizeFolderId(folderId)) return read();
      return setActiveFolder(fallbackFolderId);
    }

    function openDialog(config = {}) {
      state = {
        ...state,
        dialog: normalizeDialog(config),
      };
      return state.dialog ? { ...state.dialog } : null;
    }

    function closeDialog() {
      state = {
        ...state,
        dialog: null,
      };
      return read();
    }

    function beginDrag(projectId) {
      state = {
        ...state,
        draggedProjectId: String(projectId || ""),
      };
      return read();
    }

    function finishDrag() {
      return beginDrag("");
    }

    return {
      read,
      setQuery,
      clearQuery,
      setActiveFolder,
      clearActiveFolderIf,
      openDialog,
      closeDialog,
      beginDrag,
      finishDrag,
    };
  }

  function normalizeFolderId(folderId) {
    return String(folderId || "all").trim() || "all";
  }

  function normalizeDialog(config = {}) {
    if (!config || typeof config !== "object") return null;
    const dialog = {};
    Object.entries(config).forEach(([key, value]) => {
      if (value !== undefined && value !== null) dialog[key] = String(value);
    });
    return Object.keys(dialog).length ? dialog : null;
  }

  return {
    createProjectBrowserState,
    normalizeFolderId,
  };
});
