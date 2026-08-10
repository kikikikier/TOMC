(function initTablePasteModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTablePaste = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTablePasteModule() {
  function createTablePaste(options = {}) {
    const maxRows = Number.isFinite(Number(options.maxRows)) ? Number(options.maxRows) : Infinity;
    const maxCols = Number.isFinite(Number(options.maxCols)) ? Number(options.maxCols) : Infinity;
    const limitStatus = typeof options.limitStatus === "function" ? options.limitStatus : defaultLimitStatus;

    function limitResult(reason, kind) {
      return {
        changed: false,
        changedCount: 0,
        reason,
        status: limitStatus(kind),
        selection: null,
        mutation: { changed: false, reason },
      };
    }

    function applyPaste(data, target = {}, matrix = [], meta = {}) {
      if (Number(target.requiredRows) > maxRows) return limitResult("row-limit", "rows");
      if (Number(target.requiredCols) > maxCols) return limitResult("column-limit", "columns");
      const rows = Array.isArray(data) ? data : [];
      const startRow = Number(target.startRow);
      const startCol = Number(target.startCol);
      if (!Number.isFinite(startRow) || !Number.isFinite(startCol) || !Array.isArray(matrix)) {
        return {
          changed: false,
          changedCount: 0,
          reason: "invalid-target",
          status: "",
          selection: null,
          mutation: { changed: false, reason: "invalid-target" },
        };
      }

      let changedCount = 0;
      const previousRows = Number(meta.previousRows);
      const previousCols = Number(meta.previousCols);
      const dimensionChanged =
        Number(target.requiredRows) > (Number.isFinite(previousRows) ? previousRows : rows.length) ||
        Number(target.requiredCols) > (Number.isFinite(previousCols) ? previousCols : 0);

      matrix.forEach((row, rowOffset) => {
        const targetRow = startRow + rowOffset;
        while (rows.length <= targetRow) rows.push(new Array(Number.isFinite(previousCols) ? previousCols : 0).fill(""));
        if (!rows[targetRow]) rows[targetRow] = [];
        (Array.isArray(row) ? row : [row]).forEach((value, colOffset) => {
          const targetCol = startCol + colOffset;
          while (rows[targetRow].length <= targetCol) rows[targetRow].push("");
          const nextValue = String(value ?? "");
          if ((rows[targetRow][targetCol] ?? "") === nextValue) return;
          rows[targetRow][targetCol] = nextValue;
          changedCount += 1;
        });
      });

      const changed = changedCount > 0 || dimensionChanged;
      return {
        changed,
        changedCount,
        reason: changed ? null : "unchanged",
        status: changed
          ? `Pasted ${changedCount} table cell${changedCount === 1 ? "" : "s"}`
          : "Table cells unchanged",
        selection: {
          startRow: target.startRow,
          startCol: target.startCol,
          endRow: target.endRow,
          endCol: target.endCol,
        },
        mutation: {
          changed,
          forceColLayout: true,
          forceRowLayout: true,
          colWidths: meta.colWidths,
          rowHeights: meta.rowHeights,
        },
      };
    }

    return {
      applyPaste,
    };
  }

  function defaultLimitStatus(kind = "rows") {
    return `Table limit: ${kind === "columns" ? "columns" : "rows"}`;
  }

  return {
    createTablePaste,
  };
});
