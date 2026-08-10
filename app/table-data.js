(function initTableDataModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableData = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableDataModule() {
  function tableDataForNode(node = {}) {
    const rows = Math.max(1, Number(node.rows) || 0);
    const cols = Math.max(1, Number(node.cols) || 0);
    return normalizeTableData(parseTableData(node.content), rows, cols);
  }

  function parseTableData(content) {
    const text = String(content || "");
    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.some(isMarkdownTableLine)) return parseTableMarkdown(text);
    const csv = parseTableCsv(text);
    return csv.length ? csv : defaultTableData();
  }

  function isMarkdownTableLine(line) {
    return /^\|/.test(line) || /\|$/.test(line) || /\s\|\s/.test(line);
  }

  function parseTableMarkdown(content) {
    const lines = String(content || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const rows = [];
    lines.forEach((line) => {
      const cells = splitTableRow(line);
      if (!cells.length) return;
      if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) return;
      rows.push(cells);
    });
    return rows.length ? rows : defaultTableData();
  }

  function parseTableCsv(content) {
    const rows = [];
    String(content || "")
      .split(/\r?\n/)
      .forEach((line) => {
        if (!line.trim()) return;
        const cells = splitCsvRow(line);
        if (cells.length) rows.push(cells);
      });
    return rows;
  }

  function splitCsvRow(line) {
    const cells = [];
    let current = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (char === "\"") {
        if (quoted && line[index + 1] === "\"") {
          current += "\"";
          index += 1;
        } else {
          quoted = !quoted;
        }
        continue;
      }
      if (char === "," && !quoted) {
        cells.push(current.trim());
        current = "";
        continue;
      }
      current += char;
    }
    cells.push(current.trim());
    return cells;
  }

  function splitTableRow(line) {
    const clean = line.replace(/^\|/, "").replace(/\|$/, "");
    if (!clean.includes("|")) return [];
    const cells = [];
    let current = "";
    let escaped = false;
    for (const char of clean) {
      if (escaped) {
        current += char === "|" ? "|" : `\\${char}`;
        escaped = false;
        continue;
      }
      if (char === "\\") {
        escaped = true;
        continue;
      }
      if (char === "|") {
        cells.push(current.trim());
        current = "";
        continue;
      }
      current += char;
    }
    if (escaped) current += "\\";
    cells.push(current.trim());
    return cells;
  }

  function normalizeTableData(data, rows = 0, cols = 0) {
    const source = Array.isArray(data) ? data : [];
    const next = source.map((row) => Array.isArray(row) ? [...row] : [String(row ?? "")]);
    const columnCount = Math.max(cols, tableColumnCount(next), 1);
    const rowCount = Math.max(rows, next.length, 1);
    while (next.length < rowCount) next.push([]);
    next.forEach((row, rowIndex) => {
      while (row.length < columnCount) row.push(rowIndex === 0 ? `Column ${row.length + 1}` : "");
      if (row.length > columnCount) row.length = columnCount;
    });
    return next;
  }

  function tableColumnCount(data) {
    const rows = Array.isArray(data) ? data : [];
    return Math.max(1, ...rows.map((row) => Array.isArray(row) ? row.length : 0));
  }

  function cellAddress(rowIndex, colIndex) {
    return `${columnName(colIndex)}${rowIndex + 1}`;
  }

  function columnName(index) {
    let n = Number(index) + 1;
    let name = "";
    while (n > 0) {
      const mod = (n - 1) % 26;
      name = String.fromCharCode(65 + mod) + name;
      n = Math.floor((n - mod) / 26);
    }
    return name;
  }

  function parseCellAddress(address) {
    const match = String(address || "").trim().toUpperCase().match(/^(\$?)([A-Z]+)(\$?)([1-9]\d*)$/);
    if (!match) return null;
    let col = 0;
    for (const char of match[2]) col = col * 26 + (char.charCodeAt(0) - 64);
    return {
      row: Number(match[4]) - 1,
      col: col - 1,
      address: `${match[2]}${match[4]}`,
      colAbsolute: match[1] === "$",
      rowAbsolute: match[3] === "$",
    };
  }

  function defaultTableData() {
    return [
      ["Topic", "Owner", "Status"],
      ["Research", "", "Open"],
      ["Draft", "", "Next"],
      ["Review", "", ""],
    ];
  }

  function defaultTableDataForSize(rows, cols) {
    const safeRows = Math.max(1, Math.round(Number(rows) || 4));
    const safeCols = Math.max(1, Math.round(Number(cols) || 3));
    return Array.from({ length: safeRows }, (_row, rowIndex) =>
      Array.from({ length: safeCols }, (_cell, colIndex) => {
        if (rowIndex === 0) return colIndex === 0 ? "Item" : `Column ${colIndex + 1}`;
        return colIndex === 0 ? `Row ${rowIndex}` : "";
      }),
    );
  }

  function serializeTableData(data) {
    const normalized = normalizeTableData(data);
    return normalized.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  }

  function escapeTableCell(value) {
    return String(value || "").replace(/\|/g, "\\|").trim();
  }

  function escapeCsvCell(value) {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) || /^\s|\s$/.test(text)
      ? `"${text.replace(/"/g, "\"\"")}"`
      : text;
  }

  return {
    tableDataForNode,
    parseTableData,
    parseTableMarkdown,
    parseTableCsv,
    splitCsvRow,
    splitTableRow,
    normalizeTableData,
    tableColumnCount,
    cellAddress,
    columnName,
    parseCellAddress,
    defaultTableData,
    defaultTableDataForSize,
    serializeTableData,
    escapeTableCell,
    escapeCsvCell,
  };
});
