(function initShareDialogStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCShareDialogState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createShareDialogStateModule() {
  function normalizeMode(mode) {
    return mode === "edit" ? "edit" : "view";
  }

  function closedState() {
    return {
      open: false,
      projectId: "",
      mode: "view",
      message: "",
      messagePersistent: false,
    };
  }

  function createShareDialogState() {
    let state = closedState();

    function read() {
      return { ...state };
    }

    function open(input = {}) {
      const projectId = String(input.projectId || "").trim();
      state = {
        open: Boolean(projectId),
        projectId,
        mode: normalizeMode(input.mode),
        message: "",
        messagePersistent: false,
      };
      return read();
    }

    function close() {
      state = closedState();
      return read();
    }

    function setResolvedMode(mode) {
      state = {
        ...state,
        mode: normalizeMode(mode),
      };
      return read();
    }

    function selectMode(mode) {
      state = {
        ...state,
        mode: normalizeMode(mode),
        message: "",
        messagePersistent: false,
      };
      return read();
    }

    function setMessage(message, options = {}) {
      state = {
        ...state,
        message: String(message || ""),
        messagePersistent: Boolean(options.persistent),
      };
      return read();
    }

    function clearMessage() {
      state = {
        ...state,
        message: "",
        messagePersistent: false,
      };
      return read();
    }

    return {
      read,
      open,
      close,
      setResolvedMode,
      selectMode,
      setMessage,
      clearMessage,
    };
  }

  return {
    createShareDialogState,
    normalizeMode,
  };
});
