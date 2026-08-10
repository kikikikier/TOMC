(function initTableCellEditSessionModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableCellEditSession = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableCellEditSessionModule() {
  function createTableCellEditSession() {
    let activeEdit = null;
    let formulaHelpDismissed = false;
    let pendingQuickTableCell = null;

    function isInlineContentEditable(element) {
      return Boolean(element?.matches?.("[contenteditable='true']"));
    }

    function startCellEdit(input = {}) {
      const cell = input.cell;
      const node = input.node || {};
      const tableId = normalizeTableId(input.tableId || node.id);
      if (!tableId || !cell) return { ok: false, reason: "invalid-cell", tableId, cell };
      if (node.type && node.type !== "table") return { ok: false, reason: "invalid-table", tableId, cell };
      if (isInlineContentEditable(cell)) return { ok: false, reason: "already-editing", tableId, cell };

      const options = input.options || {};
      const hasInitialText = Object.prototype.hasOwnProperty.call(options, "initialText") && options.initialText !== undefined;
      const originalText = String(cell.dataset?.raw ?? cell.textContent ?? "");
      const nextText = hasInitialText ? String(options.initialText) : originalText;
      const selectionMode = hasInitialText || options.selectAll === false ? "caret" : "select-all";
      const caretOffset = selectionMode === "caret" ? nextText.length : null;
      return {
        ok: true,
        tableId,
        cell,
        originalText,
        nextText,
        selectionMode,
        caretOffset,
        lockId: tableId,
        activeEdit: { tableId, cell, originalText },
      };
    }

    function finishCellEdit(input = {}) {
      const cell = input.cell;
      const node = input.node || {};
      const tableId = normalizeTableId(input.tableId || node.id);
      if (!tableId || !cell) return { ok: false, changed: false, reason: "invalid-cell", tableId, cell };
      if (!isInlineContentEditable(cell)) return { ok: false, changed: false, reason: "not-editing", tableId, cell };
      if (!node || node.type && node.type !== "table") return { ok: false, changed: false, reason: "missing-table", tableId, cell };

      const editPlan = input.editPlan || {};
      if (!editPlan.ok) {
        return {
          ok: false,
          changed: false,
          reason: editPlan.reason || "invalid-edit",
          tableId,
          cell,
          clearEditable: false,
          releaseLockId: "",
        };
      }

      const changed = Boolean(editPlan.changed);
      return {
        ok: true,
        changed,
        tableId,
        cell,
        operation: changed ? editPlan.operation || null : null,
        clearEditable: true,
        releaseLockId: tableId,
        selectTableId: tableId,
        renderOnly: !changed,
      };
    }

    function cancelCellEdit(input = {}) {
      const cell = input.cell || input.activeEdit?.cell;
      const tableId = normalizeTableId(input.tableId || input.activeEdit?.tableId);
      if (!tableId || !cell) return { ok: false, reason: "invalid-cell", tableId, cell };
      const restoreText = String(input.activeEdit?.originalText ?? cell.dataset?.original ?? "");
      return {
        ok: true,
        tableId,
        cell,
        restoreText,
        clearEditable: true,
        releaseLockId: tableId,
        selectTableId: tableId,
      };
    }

    function setActiveEdit(input = {}) {
      const tableId = normalizeTableId(input.tableId);
      const cell = input.cell;
      if (!tableId || !cell) return { ok: false, reason: "invalid-cell", activeEdit: readActiveEdit() };
      activeEdit = {
        tableId,
        cell,
        originalText: String(input.originalText ?? ""),
      };
      formulaHelpDismissed = false;
      return { ok: true, activeEdit: readActiveEdit() };
    }

    function readActiveEdit() {
      return activeEdit ? { ...activeEdit } : null;
    }

    function clearActiveEditForCell(cell) {
      if (!cell || activeEdit?.cell !== cell) return { cleared: false, activeEdit: readActiveEdit() };
      activeEdit = null;
      formulaHelpDismissed = false;
      return { cleared: true, activeEdit: null };
    }

    function setFormulaHelpDismissed(dismiss = true) {
      formulaHelpDismissed = Boolean(dismiss);
      return formulaHelpDismissed;
    }

    function isFormulaHelpDismissed() {
      return formulaHelpDismissed;
    }

    function rememberPendingQuickTableCell(input = {}) {
      const tableId = normalizeTableId(input.tableId);
      const cell = input.cell;
      if (!tableId || !cell) return { ok: false, reason: "invalid-cell", tableId, cell };
      pendingQuickTableCell = {
        tableId,
        cell,
        address: String(cell.dataset?.address || ""),
        at: timestamp(input.now),
      };
      return { ok: true, ...pendingQuickTableCell };
    }

    function consumePendingQuickTableCell(input = {}) {
      const event = input.event || {};
      if (!input.boardEditingAllowed) return { ok: false, reason: "editing-disabled" };
      if (!pendingQuickTableCell) return { ok: false, reason: "empty" };
      if (event.ctrlKey || event.metaKey || event.altKey) return { ok: false, reason: "modified-key" };
      const key = String(event.key || "");
      if (key.length !== 1) return { ok: false, reason: "non-character-key" };

      const maxAgeMs = Number.isFinite(input.maxAgeMs) ? input.maxAgeMs : 4000;
      if (timestamp(input.now) - pendingQuickTableCell.at > maxAgeMs) {
        pendingQuickTableCell = null;
        return { ok: false, reason: "expired" };
      }

      const { tableId, cell } = pendingQuickTableCell;
      if (!cell?.isConnected) return { ok: false, reason: "disconnected-cell" };
      if (!isTableSelected(tableId, input)) return { ok: false, reason: "table-not-selected" };

      pendingQuickTableCell = null;
      return {
        ok: true,
        tableId,
        cell,
        initialText: key,
        preventDefault: true,
        stopPropagation: true,
      };
    }

    function readPendingQuickTableCell() {
      return pendingQuickTableCell ? { ...pendingQuickTableCell } : null;
    }

    function clearPendingQuickTableCell() {
      pendingQuickTableCell = null;
    }

    return {
      isInlineContentEditable,
      startCellEdit,
      finishCellEdit,
      cancelCellEdit,
      setActiveEdit,
      readActiveEdit,
      clearActiveEditForCell,
      setFormulaHelpDismissed,
      isFormulaHelpDismissed,
      rememberPendingQuickTableCell,
      consumePendingQuickTableCell,
      readPendingQuickTableCell,
      clearPendingQuickTableCell,
    };
  }

  function normalizeTableId(value) {
    return String(value || "").trim();
  }

  function timestamp(value) {
    return Number.isFinite(value) ? value : Date.now();
  }

  function isTableSelected(tableId, input = {}) {
    if (typeof input.isTableSelected === "function") return Boolean(input.isTableSelected(tableId));
    return Boolean(input.selectedTableIds?.has?.(tableId));
  }

  return {
    createTableCellEditSession,
  };
});
