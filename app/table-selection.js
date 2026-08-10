(function initTableSelectionModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableSelection = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableSelectionModule() {
  function createTableSelection(options = {}) {
    const cellAddress = typeof options.cellAddress === "function" ? options.cellAddress : defaultCellAddress;
    const tableSelectionReference = typeof options.tableSelectionReference === "function"
      ? options.tableSelectionReference
      : defaultTableSelectionReference;

    function tableCellKey(row, col) {
      return `${Number(row)}:${Number(col)}`;
    }

    function tableCellCoordsFromKey(key) {
      const [row, col] = String(key || "")
        .split(":")
        .map((part) => Number(part));
      return {
        row: Number.isFinite(row) ? row : 0,
        col: Number.isFinite(col) ? col : 0,
      };
    }

    function sortTableCellKeys(keys) {
      return [...new Set(keys || [])].sort((a, b) => {
        const cellA = tableCellCoordsFromKey(a);
        const cellB = tableCellCoordsFromKey(b);
        return cellA.row - cellB.row || cellA.col - cellB.col;
      });
    }

    function tableCellRectKeys(anchorRow, anchorCol, focusRow = anchorRow, focusCol = anchorCol) {
      const minRow = Math.min(Number(anchorRow), Number(focusRow));
      const maxRow = Math.max(Number(anchorRow), Number(focusRow));
      const minCol = Math.min(Number(anchorCol), Number(focusCol));
      const maxCol = Math.max(Number(anchorCol), Number(focusCol));
      if (![minRow, maxRow, minCol, maxCol].every(Number.isFinite)) return [];
      const cells = [];
      for (let row = minRow; row <= maxRow; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) cells.push(tableCellKey(row, col));
      }
      return cells;
    }

    function tableSelectionCellKeys(selection) {
      if (!selection) return [];
      if (Array.isArray(selection.cells)) return sortTableCellKeys(selection.cells);
      return tableCellRectKeys(selection.anchorRow, selection.anchorCol, selection.focusRow, selection.focusCol);
    }

    function tableSelectionCellKeySet(selection) {
      return new Set(tableSelectionCellKeys(selection));
    }

    function tableSelectionRange(selection) {
      const cells = tableSelectionCellKeys(selection);
      if (!selection || !cells.length) return null;
      const coords = cells.map(tableCellCoordsFromKey);
      return {
        minRow: Math.min(...coords.map((cell) => cell.row)),
        maxRow: Math.max(...coords.map((cell) => cell.row)),
        minCol: Math.min(...coords.map((cell) => cell.col)),
        maxCol: Math.max(...coords.map((cell) => cell.col)),
      };
    }

    function nextTableCellSelectionState(previous, input = {}) {
      const tableId = String(input.tableId || "");
      const row = Number(input.row);
      const col = Number(input.col);
      if (!tableId || !Number.isFinite(row) || !Number.isFinite(col)) return null;

      const sameTable = previous?.tableId === tableId;
      const isAdditive = Boolean(input.ctrlKey || input.metaKey);
      const isRange = Boolean(input.shiftKey && sameTable);
      const previousCells = sameTable ? tableSelectionCellKeys(previous) : [];
      const key = tableCellKey(row, col);
      const anchorRow = isRange && Number.isFinite(Number(previous.anchorRow)) ? Number(previous.anchorRow) : row;
      const anchorCol = isRange && Number.isFinite(Number(previous.anchorCol)) ? Number(previous.anchorCol) : col;
      let cells;

      if (isRange) {
        const rangeCells = tableCellRectKeys(anchorRow, anchorCol, row, col);
        cells = isAdditive ? [...previousCells, ...rangeCells] : rangeCells;
      } else if (isAdditive && sameTable) {
        const set = new Set(previousCells);
        if (set.has(key)) set.delete(key);
        else set.add(key);
        cells = [...set];
      } else {
        cells = [key];
      }

      cells = sortTableCellKeys(cells);
      if (!cells.length) return null;
      return {
        tableId,
        anchorRow,
        anchorCol,
        focusRow: row,
        focusCol: col,
        cells,
        dragging: Boolean(input.dragging && !isAdditive),
        pointerId: input.pointerId,
      };
    }

    function updateTableCellSelectionDrag(selection, input = {}) {
      if (!selection?.dragging) return null;
      const row = Number(input.row);
      const col = Number(input.col);
      if (!Number.isFinite(row) || !Number.isFinite(col)) return null;
      if (row === selection.focusRow && col === selection.focusCol) return null;
      return {
        ...selection,
        focusRow: row,
        focusCol: col,
        cells: tableCellRectKeys(selection.anchorRow, selection.anchorCol, row, col),
      };
    }

    function finishTableCellSelectionDrag(selection) {
      if (!selection) return null;
      return {
        ...selection,
        dragging: false,
        pointerId: undefined,
      };
    }

    function selectionMatrix(input = {}) {
      const selection = input.selection;
      const node = input.node;
      const range = tableSelectionRange(selection);
      if (!selection || !node || node.type !== "table" || !range) return null;
      const data = Array.isArray(input.data) ? input.data : [];
      const displayData = Array.isArray(input.displayData) ? input.displayData : data;
      const selectedCells = tableSelectionCellKeySet(selection);
      const rows = [];
      const displayRows = [];
      for (let row = range.minRow; row <= range.maxRow; row += 1) {
        const cells = [];
        const displayCells = [];
        for (let col = range.minCol; col <= range.maxCol; col += 1) {
          const selected = selectedCells.has(tableCellKey(row, col));
          cells.push(selected ? data[row]?.[col] ?? "" : "");
          displayCells.push(selected ? displayData[row]?.[col] ?? "" : "");
        }
        rows.push(cells);
        displayRows.push(displayCells);
      }
      return { node, range, rows, displayRows, selectedCellCount: selectedCells.size };
    }

    function selectionReference(selection) {
      const range = tableSelectionRange(selection);
      if (!selection || !range) return "";
      return tableSelectionReference({ tableId: selection.tableId, range }) || "";
    }

    function selectionLabel(selection) {
      return selectionReference(selection) || "selected cells";
    }

    function selectionSingleAddress(selection) {
      const range = tableSelectionRange(selection);
      if (!range || range.minRow !== range.maxRow || range.minCol !== range.maxCol) return "";
      return cellAddress(range.minRow, range.minCol);
    }

    function selectionMetrics(selection) {
      const range = tableSelectionRange(selection);
      const cells = tableSelectionCellKeys(selection);
      return {
        selectedCount: cells.length,
        rowCount: range ? range.maxRow - range.minRow + 1 : 0,
        columnCount: range ? range.maxCol - range.minCol + 1 : 0,
      };
    }

    function selectionClassState(selection, input = {}) {
      const row = Number(input.row);
      const col = Number(input.col);
      if (!selection || !Number.isFinite(row) || !Number.isFinite(col)) return { selected: false, anchor: false };
      const selectedCells = input.selectedCells instanceof Set ? input.selectedCells : tableSelectionCellKeySet(selection);
      const selected = selectedCells.has(tableCellKey(row, col));
      const anchor = selected && row === Number(selection.anchorRow) && col === Number(selection.anchorCol);
      return { selected, anchor };
    }

    function pasteTarget(selection, matrix) {
      if (!selection || !Array.isArray(matrix) || !matrix.length) return null;
      const range = tableSelectionRange(selection);
      const startRow = range?.minRow ?? Number(selection.focusRow);
      const startCol = range?.minCol ?? Number(selection.focusCol);
      if (!Number.isFinite(startRow) || !Number.isFinite(startCol)) return null;
      const rowCount = matrix.length;
      const columnCount = Math.max(...matrix.map((row) => Array.isArray(row) ? row.length : 0), 1);
      return {
        startRow,
        startCol,
        endRow: startRow + rowCount - 1,
        endCol: startCol + columnCount - 1,
        requiredRows: startRow + rowCount,
        requiredCols: startCol + columnCount,
        rowCount,
        columnCount,
      };
    }

    function normalizeSelection(selection) {
      const tableId = String(selection?.tableId || "");
      if (!tableId) return null;
      const anchorRow = Number(selection.anchorRow);
      const anchorCol = Number(selection.anchorCol);
      const focusRow = Number(selection.focusRow ?? selection.anchorRow);
      const focusCol = Number(selection.focusCol ?? selection.anchorCol);
      if (![anchorRow, anchorCol, focusRow, focusCol].every(Number.isFinite)) return null;
      const cells = tableSelectionCellKeys({
        ...selection,
        tableId,
        anchorRow,
        anchorCol,
        focusRow,
        focusCol,
      });
      if (!cells.length) return null;
      const next = {
        tableId,
        anchorRow,
        anchorCol,
        focusRow,
        focusCol,
        cells,
        dragging: Boolean(selection.dragging),
        pointerId: selection.pointerId,
      };
      return next;
    }

    function cloneSelection(selection) {
      if (!selection) return null;
      const next = {
        ...selection,
        cells: tableSelectionCellKeys(selection),
        dragging: Boolean(selection.dragging),
      };
      return next;
    }

    function createSelectionState() {
      let activeSelection = null;

      function read() {
        return cloneSelection(activeSelection);
      }

      function snapshot() {
        const cells = tableSelectionCellKeys(activeSelection);
        return {
          active: Boolean(activeSelection),
          tableId: activeSelection?.tableId || null,
          selectedCount: cells.length,
          dragging: Boolean(activeSelection?.dragging),
          pointerId: activeSelection?.pointerId,
        };
      }

      function apply(selection) {
        activeSelection = normalizeSelection(selection);
        return read();
      }

      function clear() {
        const hadSelection = Boolean(activeSelection);
        activeSelection = null;
        return { hadSelection };
      }

      function start(input = {}) {
        const nextSelection = nextTableCellSelectionState(activeSelection, input);
        activeSelection = normalizeSelection(nextSelection);
        return read();
      }

      function pointerMatches(pointerId) {
        return activeSelection?.pointerId === undefined || pointerId === undefined || activeSelection.pointerId === pointerId;
      }

      function updateDrag(input = {}) {
        if (!activeSelection?.dragging || !pointerMatches(input.pointerId)) return null;
        const nextSelection = updateTableCellSelectionDrag(activeSelection, input);
        if (!nextSelection) return null;
        activeSelection = normalizeSelection(nextSelection);
        return read();
      }

      function finishDrag(input = {}) {
        if (!activeSelection?.dragging || !pointerMatches(input.pointerId)) return null;
        activeSelection = normalizeSelection(finishTableCellSelectionDrag(activeSelection));
        return read();
      }

      function isActiveForTable(tableId) {
        return Boolean(activeSelection && activeSelection.tableId === String(tableId || ""));
      }

      return {
        read,
        snapshot,
        apply,
        clear,
        start,
        updateDrag,
        finishDrag,
        isActiveForTable,
      };
    }

    return {
      tableCellKey,
      tableCellCoordsFromKey,
      sortTableCellKeys,
      tableCellRectKeys,
      tableSelectionCellKeys,
      tableSelectionCellKeySet,
      tableSelectionRange,
      nextTableCellSelectionState,
      updateTableCellSelectionDrag,
      finishTableCellSelectionDrag,
      selectionMatrix,
      selectionReference,
      selectionLabel,
      selectionSingleAddress,
      selectionMetrics,
      selectionClassState,
      pasteTarget,
      createSelectionState,
    };
  }

  function defaultCellAddress(row, col) {
    let index = Math.max(0, Number(col) || 0) + 1;
    let name = "";
    while (index > 0) {
      const remainder = (index - 1) % 26;
      name = String.fromCharCode(65 + remainder) + name;
      index = Math.floor((index - 1) / 26);
    }
    return `${name}${Math.max(0, Number(row) || 0) + 1}`;
  }

  function defaultTableSelectionReference({ tableId, range }) {
    if (!tableId || !range) return "";
    return `${tableId}:${defaultCellAddress(range.minRow, range.minCol)}-${defaultCellAddress(range.maxRow, range.maxCol)}`;
  }

  return {
    createTableSelection,
  };
});
