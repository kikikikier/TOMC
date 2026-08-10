(function initTableStructureCommandsModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableStructureCommands = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableStructureCommandsModule() {
  function createTableStructureCommands(options = {}) {
    const tableColumnCount = typeof options.tableColumnCount === "function" ? options.tableColumnCount : defaultTableColumnCount;
    const tableViewMode = typeof options.tableViewMode === "function" ? options.tableViewMode : defaultTableViewMode;
    const canAddTableRows = typeof options.canAddTableRows === "function" ? options.canAddTableRows : () => true;
    const canAddTableColumns = typeof options.canAddTableColumns === "function" ? options.canAddTableColumns : () => true;
    const tableAppendColumnWidth = typeof options.tableAppendColumnWidth === "function" ? options.tableAppendColumnWidth : () => 140;
    const tableAppendRowHeight = typeof options.tableAppendRowHeight === "function" ? options.tableAppendRowHeight : () => 46;
    const tableLimit = typeof options.tableLimit === "function" ? options.tableLimit : defaultTableLimit;

    function noChange(reason, status = "") {
      return {
        changed: false,
        reason,
        status,
        mutation: { changed: false, reason },
      };
    }

    function changed(mutation, status = "") {
      return {
        changed: true,
        reason: null,
        status,
        mutation: {
          ...mutation,
          changed: true,
        },
      };
    }

    function applyStructureCommand(data, meta = {}, command = {}) {
      const action = String(command.action || "");
      if (action === "add-row") return addRow(data, meta, command);
      if (action === "add-column") return addColumn(data, meta, command);
      if (action === "remove-row") return removeRow(data, meta, command);
      if (action === "remove-column") return removeColumn(data, meta, command);
      return noChange("unknown-command");
    }

    function limitStatus(kind = "rows") {
      return tableLimit(kind).message;
    }

    function addColumn(data, meta, command) {
      if (!canAddTableColumns(data)) return noChange("column-limit", limitStatus("columns"));
      const edge = command.edge === "left" ? "left" : "right";
      const edgeSpecified = command.edge === "left" || command.edge === "right";
      const atLeft = edge === "left";
      const nextCol = tableColumnCount(data) + 1;
      const plain = tableViewMode(command.node) === "plain";
      data.forEach((row, index) => {
        const value = !plain && index === 0 ? `Column ${atLeft ? 1 : nextCol}` : "";
        if (atLeft) row.unshift(value);
        else row.push(value);
      });
      return changed({
        forceColLayout: true,
        colWidths: atLeft
          ? [tableAppendColumnWidth(meta.colWidths, "left"), ...(meta.colWidths || [])]
          : [...(meta.colWidths || []), tableAppendColumnWidth(meta.colWidths, "right")],
        keepRightEdge: edgeSpecified ? !atLeft : undefined,
      }, command.announce ? (atLeft ? "Added table column left" : "Added table column right") : "");
    }

    function addRow(data, meta, command) {
      if (!canAddTableRows(data)) return noChange("row-limit", limitStatus("rows"));
      const edge = command.edge === "top" ? "top" : "bottom";
      const edgeSpecified = command.edge === "top" || command.edge === "bottom";
      const atTop = edge === "top";
      const row = new Array(tableColumnCount(data)).fill("");
      if (atTop) data.unshift(row);
      else data.push(row);
      return changed({
        forceRowLayout: true,
        rowHeights: atTop
          ? [tableAppendRowHeight(meta.rowHeights, "top"), ...(meta.rowHeights || [])]
          : [...(meta.rowHeights || []), tableAppendRowHeight(meta.rowHeights, "bottom")],
        keepBottomEdge: edgeSpecified ? !atTop : undefined,
      }, command.announce ? (atTop ? "Added table row above" : "Added table row below") : "");
    }

    function removeColumn(data, meta, command) {
      if (tableColumnCount(data) <= 1) {
        return noChange("minimum-column", command.announce ? "Table needs at least one column" : "");
      }
      const edge = command.edge === "left" ? "left" : "right";
      const edgeSpecified = command.edge === "left" || command.edge === "right";
      const atLeft = edge === "left";
      data.forEach((row) => {
        if (atLeft) row.shift();
        else row.pop();
      });
      return changed({
        forceColLayout: true,
        colWidths: atLeft ? (meta.colWidths || []).slice(1) : (meta.colWidths || []).slice(0, -1),
        keepRightEdge: edgeSpecified ? true : undefined,
      }, command.announce ? (atLeft ? "Removed table column left" : "Removed table column right") : "");
    }

    function removeRow(data, meta, command) {
      if (data.length <= 1) {
        return noChange("minimum-row", command.announce ? "Table needs at least one row" : "");
      }
      const edge = command.edge === "top" ? "top" : "bottom";
      const edgeSpecified = command.edge === "top" || command.edge === "bottom";
      const atTop = edge === "top";
      if (atTop) data.shift();
      else data.pop();
      return changed({
        forceRowLayout: true,
        rowHeights: atTop ? (meta.rowHeights || []).slice(1) : (meta.rowHeights || []).slice(0, -1),
        keepBottomEdge: edgeSpecified ? true : undefined,
      }, command.announce ? (atTop ? "Removed table row above" : "Removed table row below") : "");
    }

    return {
      applyStructureCommand,
      limitStatus,
    };
  }

  function defaultTableColumnCount(data) {
    const rows = Array.isArray(data) ? data : [];
    return Math.max(1, ...rows.map((row) => Array.isArray(row) ? row.length : 0));
  }

  function defaultTableViewMode(node) {
    return String(node?.mode || node?.view || "titled").toLowerCase() === "plain" ? "plain" : "titled";
  }

  function defaultTableLimit(kind = "rows") {
    const safeKind = kind === "columns" ? "columns" : "rows";
    return { kind: safeKind, limit: 0, message: `Table limit: ${safeKind}` };
  }

  return {
    createTableStructureCommands,
  };
});
