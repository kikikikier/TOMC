(function initBoardSessionStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardSessionState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardSessionStateModule() {
  function cleanId(value) {
    return String(value || "").trim();
  }

  function normalizeState(input = {}) {
    const projectId = cleanId(input.projectId);
    const shareId = cleanId(input.shareId);
    const readOnly = Boolean(input.readOnly);
    const shared = Boolean(shareId);
    const mode = shared ? (readOnly ? "public-view" : "public-edit") : "private";
    return {
      projectId,
      shareId,
      readOnly,
      shared,
      mode,
    };
  }

  function createBoardSessionState(options = {}) {
    let state = normalizeState(options);

    function read() {
      return { ...state };
    }

    function setPrivateProject(input = {}) {
      state = normalizeState({
        projectId: input.projectId,
        shareId: "",
        readOnly: Boolean(input.readOnly),
      });
      return read();
    }

    function setPublicProject(input = {}) {
      state = normalizeState({
        projectId: input.projectId,
        shareId: input.shareId,
        readOnly: input.readOnly,
      });
      return read();
    }

    function setCurrentProjectId(projectId) {
      state = normalizeState({
        ...state,
        projectId,
      });
      return read();
    }

    function setCurrentShareId(shareId) {
      state = normalizeState({
        ...state,
        shareId,
      });
      return read();
    }

    function setReadOnly(readOnly) {
      state = normalizeState({
        ...state,
        readOnly,
      });
      return read();
    }

    function currentProjectId() {
      return state.projectId;
    }

    function currentShareId() {
      return state.shareId;
    }

    function isReadOnly() {
      return state.readOnly;
    }

    function isShared() {
      return state.shared;
    }

    function boardKey(fallback = "local") {
      return state.projectId || String(fallback || "local");
    }

    return {
      read,
      setPrivateProject,
      setPublicProject,
      setCurrentProjectId,
      setCurrentShareId,
      setReadOnly,
      currentProjectId,
      currentShareId,
      isReadOnly,
      isShared,
      boardKey,
    };
  }

  return {
    createBoardSessionState,
    normalizeState,
  };
});
