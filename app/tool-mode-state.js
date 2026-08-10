(function initToolModeStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCToolModeState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createToolModeStateModule() {
  const SHAPE_KINDS = Object.freeze(["rect", "ellipse", "diamond", "line", "arrow"]);
  const OBJECT_KINDS = Object.freeze(["frame", "table"]);
  const TOOL_KEYS = Object.freeze(["shape", "object", "ink", "latex", "note", "comment", "text"]);

  function emptyToolMode() {
    return {
      shapeTool: null,
      objectTool: null,
      inkTool: false,
      latexDrawTool: false,
      noteTool: false,
      commentTool: false,
      textTool: false,
    };
  }

  function normalizeShapeKind(kind) {
    const value = String(kind || "rect");
    return SHAPE_KINDS.includes(value) ? value : "rect";
  }

  function normalizeObjectKind(kind) {
    const value = String(kind || "frame");
    return OBJECT_KINDS.includes(value) ? value : "frame";
  }

  function stateForTool(mode, options = {}) {
    const state = emptyToolMode();
    const tool = String(mode || "select");
    if (tool === "shape") state.shapeTool = normalizeShapeKind(options.kind);
    else if (tool === "object") state.objectTool = normalizeObjectKind(options.kind);
    else if (tool === "ink") state.inkTool = true;
    else if (tool === "latex") state.latexDrawTool = true;
    else if (tool === "note") state.noteTool = true;
    else if (tool === "comment") state.commentTool = true;
    else if (tool === "text") state.textTool = true;
    return state;
  }

  function activeToolEntries(state = {}) {
    const entries = [];
    if (state.shapeTool) entries.push(["shape", normalizeShapeKind(state.shapeTool)]);
    if (state.objectTool) entries.push(["object", normalizeObjectKind(state.objectTool)]);
    if (state.inkTool) entries.push(["ink", true]);
    if (state.latexDrawTool) entries.push(["latex", true]);
    if (state.noteTool) entries.push(["note", true]);
    if (state.commentTool) entries.push(["comment", true]);
    if (state.textTool) entries.push(["text", true]);
    return entries;
  }

  function activeCount(state = {}) {
    return activeToolEntries(state).length;
  }

  function normalizeToolMode(state = {}) {
    const first = activeToolEntries(state)[0];
    if (!first) return { state: emptyToolMode(), activeTool: "select", activeCount: 0 };
    const [tool, value] = first;
    const next = stateForTool(tool, { kind: value });
    return { state: next, activeTool: tool, activeCount: activeCount(state) };
  }

  function selectToolMode(mode, options = {}) {
    const tool = String(mode || "select");
    const state = stateForTool(tool, options);
    const activeTool = TOOL_KEYS.includes(tool) ? tool : "select";
    return { state, activeTool, activeCount: activeCount(state) };
  }

  function deactivateToolMode(state = {}, toolName = "") {
    const next = { ...emptyToolMode(), ...state };
    const tool = String(toolName || "");
    if (tool === "shape") next.shapeTool = null;
    else if (tool === "object") next.objectTool = null;
    else if (tool === "ink") next.inkTool = false;
    else if (tool === "latex") next.latexDrawTool = false;
    else if (tool === "note") next.noteTool = false;
    else if (tool === "comment") next.commentTool = false;
    else if (tool === "text") next.textTool = false;
    return normalizeToolMode(next);
  }

  function createToolModeState() {
    let currentState = emptyToolMode();

    function snapshot() {
      return { ...currentState };
    }

    function replace(state = {}) {
      currentState = normalizeToolMode(state).state;
      return snapshot();
    }

    function select(mode, options = {}) {
      currentState = selectToolMode(mode, options).state;
      return snapshot();
    }

    function deactivate(toolName = "") {
      currentState = deactivateToolMode(currentState, toolName).state;
      return snapshot();
    }

    function activeTool() {
      return normalizeToolMode(currentState).activeTool;
    }

    function isAnyActive() {
      return activeCount(currentState) > 0;
    }

    return {
      empty: emptyToolMode,
      selectToolMode,
      deactivateToolMode,
      normalizeToolMode,
      activeCount,
      snapshot,
      replace,
      select,
      deactivate,
      activeTool,
      isAnyActive,
    };
  }

  return {
    createToolModeState,
    emptyToolMode,
    selectToolMode,
    deactivateToolMode,
    normalizeToolMode,
    activeCount,
  };
});
