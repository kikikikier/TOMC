(function initLiveVisualizationSourceModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCLiveVisualizationSource = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createLiveVisualizationSourceModule() {
  function normalizeSourceTableId(value) {
    return String(value || "").trim().replace(/^#/, "");
  }

  function defaultCellAddress(row, col) {
    let index = Number(col) + 1;
    let name = "";
    while (index > 0) {
      const remainder = (index - 1) % 26;
      name = String.fromCharCode(65 + remainder) + name;
      index = Math.floor((index - 1) / 26);
    }
    return `${name}${Number(row) + 1}`;
  }

  function defaultParseCellAddress(address) {
    const match = String(address || "").trim().replace(/\$/g, "").match(/^([A-Z]+)([1-9]\d*)$/i);
    if (!match) return null;
    let col = 0;
    for (const char of match[1].toUpperCase()) col = col * 26 + char.charCodeAt(0) - 64;
    return { row: Number(match[2]) - 1, col: col - 1 };
  }

  function sourceRangeFromSelectionRange(range, options = {}) {
    if (!range) return "";
    const cellAddress = typeof options.cellAddress === "function" ? options.cellAddress : defaultCellAddress;
    const minRow = Number(range.minRow);
    const minCol = Number(range.minCol);
    const maxRow = Number(range.maxRow);
    const maxCol = Number(range.maxCol);
    if (![minRow, minCol, maxRow, maxCol].every(Number.isFinite)) return "";
    const start = cellAddress(Math.min(minRow, maxRow), Math.min(minCol, maxCol));
    const end = cellAddress(Math.max(minRow, maxRow), Math.max(minCol, maxCol));
    return start === end ? start : `${start}:${end}`;
  }

  function parseSourceRange(sourceRange, rowCount, colCount, options = {}) {
    const text = String(sourceRange || "").trim().replace(/^#?[^!]+!/, "");
    if (!text) return {
      minRow: 0,
      minCol: 0,
      maxRow: Math.max(0, rowCount - 1),
      maxCol: Math.max(0, colCount - 1),
    };
    const parseCellAddress = typeof options.parseCellAddress === "function"
      ? options.parseCellAddress
      : defaultParseCellAddress;
    const parts = text.split(":").map((part) => parseCellAddress(part));
    if (!parts[0]) return null;
    const end = parts[1] || parts[0];
    if (!end) return null;
    const minRow = clamp(Math.min(parts[0].row, end.row), 0, Math.max(0, rowCount - 1));
    const maxRow = clamp(Math.max(parts[0].row, end.row), 0, Math.max(0, rowCount - 1));
    const minCol = clamp(Math.min(parts[0].col, end.col), 0, Math.max(0, colCount - 1));
    const maxCol = clamp(Math.max(parts[0].col, end.col), 0, Math.max(0, colCount - 1));
    return { minRow, minCol, maxRow, maxCol };
  }

  function clamp(value, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return min;
    return Math.max(min, Math.min(max, number));
  }

  function columnCount(rows) {
    return Math.max(0, ...matrixRows(rows).map((row) => row.length));
  }

  function matrixRows(rows) {
    return Array.isArray(rows) ? rows.filter((row) => Array.isArray(row)) : [];
  }

  function sliceRows(rows, sourceRange, options = {}) {
    const matrix = matrixRows(rows);
    if (!matrix.length) return [];
    const cols = columnCount(matrix);
    if (!cols) return [];
    const range = parseSourceRange(sourceRange, matrix.length, cols, options);
    if (!range) return matrix.map((row) => [...row]);
    const next = [];
    for (let rowIndex = range.minRow; rowIndex <= range.maxRow; rowIndex += 1) {
      const sourceRow = matrix[rowIndex] || [];
      const row = [];
      for (let colIndex = range.minCol; colIndex <= range.maxCol; colIndex += 1) {
        row.push(sourceRow[colIndex] ?? "");
      }
      next.push(row);
    }
    return next;
  }

  function defaultSerializeTableData(rows) {
    return matrixRows(rows).map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  }

  function parseCsvRows(content) {
    const text = String(content || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (quoted) {
        if (char === '"' && text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else if (char === '"') {
          quoted = false;
        } else {
          cell += char;
        }
        continue;
      }
      if (char === '"') {
        quoted = true;
      } else if (char === ",") {
        row.push(cell);
        cell = "";
      } else if (char === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }
    row.push(cell);
    rows.push(row);
    return rows
      .map((items) => {
        let last = items.length - 1;
        while (last >= 0 && !String(items[last] ?? "").trim()) last -= 1;
        return items.slice(0, last + 1);
      })
      .filter((items) => items.some((item) => String(item ?? "").trim()));
  }

  function normalizeComparableCell(value) {
    return String(value ?? "").trim().replace(/\s+/g, " ");
  }

  function legacyRowsEqual(candidateRows, sourceRows, startRow, startCol) {
    for (let rowIndex = 0; rowIndex < candidateRows.length; rowIndex += 1) {
      const candidateRow = candidateRows[rowIndex] || [];
      const sourceRow = sourceRows[startRow + rowIndex] || [];
      for (let colIndex = 0; colIndex < candidateRow.length; colIndex += 1) {
        if (normalizeComparableCell(candidateRow[colIndex]) !== normalizeComparableCell(sourceRow[startCol + colIndex])) {
          return false;
        }
      }
    }
    return true;
  }

  function inferSourceFromLegacyVisualizationContent(content, rows, options = {}) {
    const candidateRows = parseCsvRows(content);
    const sourceRows = matrixRows(rows);
    if (!candidateRows.length || !sourceRows.length) return null;
    const candidateCols = columnCount(candidateRows);
    const sourceCols = columnCount(sourceRows);
    if (!candidateCols || candidateCols > sourceCols || candidateRows.length > sourceRows.length) return null;
    const cellAddress = typeof options.cellAddress === "function" ? options.cellAddress : defaultCellAddress;
    for (let rowIndex = 0; rowIndex <= sourceRows.length - candidateRows.length; rowIndex += 1) {
      for (let colIndex = 0; colIndex <= sourceCols - candidateCols; colIndex += 1) {
        if (!legacyRowsEqual(candidateRows, sourceRows, rowIndex, colIndex)) continue;
        const start = cellAddress(rowIndex, colIndex);
        const end = cellAddress(rowIndex + candidateRows.length - 1, colIndex + candidateCols - 1);
        return {
          sourceRange: start === end ? start : `${start}:${end}`,
          rowCount: candidateRows.length,
          colCount: candidateCols,
        };
      }
    }
    return null;
  }

  function escapeCsvCell(value) {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) || /^\s|\s$/.test(text)
      ? `"${text.replace(/"/g, "\"\"")}"`
      : text;
  }

  function sourceTableNode(layout, sourceTable) {
    const sourceTableId = normalizeSourceTableId(sourceTable);
    if (!sourceTableId) return null;
    return (layout?.nodes || []).find((node) => node?.id === sourceTableId && node.type === "table") || null;
  }

  function resolveVisualizationSourceNode(node = {}, layout = {}, options = {}) {
    const sourceTableId = normalizeSourceTableId(node.sourceTable || node.table || node.sourceTableId || "");
    if (!sourceTableId) return node;
    const tableNode = sourceTableNode(layout, sourceTableId);
    if (!tableNode) return { ...node, sourceTable: sourceTableId, sourceResolved: false };

    const displayRows = typeof options.tableDisplayDataForNode === "function"
      ? options.tableDisplayDataForNode(tableNode)
      : null;
    const rawRows = displayRows || (typeof options.tableDataForNode === "function" ? options.tableDataForNode(tableNode) : null);
    const rows = sliceRows(rawRows, node.sourceRange || "", options);
    if (!rows.length) return { ...node, sourceTable: sourceTableId, sourceResolved: false };
    const serializeTableData = typeof options.serializeTableData === "function"
      ? options.serializeTableData
      : defaultSerializeTableData;
    const content = serializeTableData(rows);
    if (!String(content || "").trim()) return { ...node, sourceTable: sourceTableId, sourceResolved: false };
    return {
      ...node,
      content,
      sourceTable: sourceTableId,
      sourceRange: String(node.sourceRange || ""),
      sourceResolved: true,
    };
  }

  return {
    normalizeSourceTableId,
    sourceRangeFromSelectionRange,
    parseSourceRange,
    sliceRows,
    parseCsvRows,
    inferSourceFromLegacyVisualizationContent,
    resolveVisualizationSourceNode,
  };
});
