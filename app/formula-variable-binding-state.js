(function initFormulaVariableBindingStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFormulaVariableBindingState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createFormulaVariableBindingStateModule() {
  function finiteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function normalizeCells(cells) {
    if (!Array.isArray(cells)) return [];
    return [...new Set(cells.map((cell) => String(cell || "").trim()).filter(Boolean))];
  }

  function normalizeSelection(selection) {
    const tableId = String(selection?.tableId || "").trim();
    if (!tableId) return null;
    const cells = normalizeCells(selection.cells);
    if (!cells.length) return null;
    return {
      tableId,
      anchorRow: finiteNumber(selection.anchorRow),
      anchorCol: finiteNumber(selection.anchorCol),
      focusRow: finiteNumber(selection.focusRow ?? selection.anchorRow),
      focusCol: finiteNumber(selection.focusCol ?? selection.anchorCol),
      cells,
      dragging: Boolean(selection.dragging),
    };
  }

  function cloneSelection(selection) {
    const normalized = normalizeSelection(selection);
    return normalized ? { ...normalized, cells: [...normalized.cells] } : null;
  }

  function createFormulaVariableBindingState() {
    let rememberedSelection = null;

    function read() {
      return cloneSelection(rememberedSelection);
    }

    function remember(selection) {
      const normalized = cloneSelection(selection);
      if (normalized) rememberedSelection = normalized;
      return read();
    }

    function candidate(liveSelection) {
      return cloneSelection(liveSelection) || read();
    }

    function clear() {
      const hadSelection = Boolean(rememberedSelection);
      rememberedSelection = null;
      return { hadSelection };
    }

    return {
      read,
      remember,
      candidate,
      clear,
    };
  }

  return {
    createFormulaVariableBindingState,
    normalizeSelection,
  };
});
