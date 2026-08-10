(function initTableFillModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableFill = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableFillModule() {
  function createTableFill(options = {}) {
    const parseCellAddress = typeof options.parseCellAddress === "function"
      ? options.parseCellAddress
      : defaultParseCellAddress;
    const columnName = typeof options.columnName === "function"
      ? options.columnName
      : defaultColumnName;
    const roundCoord = typeof options.roundCoord === "function"
      ? options.roundCoord
      : defaultRoundCoord;

    function tableFillRange(dragState) {
      if (!dragState) return null;
      return {
        minRow: Math.min(dragState.startRow, dragState.currentRow),
        maxRow: Math.max(dragState.startRow, dragState.currentRow),
        minCol: Math.min(dragState.startCol, dragState.currentCol),
        maxCol: Math.max(dragState.startCol, dragState.currentCol),
      };
    }

    function tableFillSeriesContext(data, dragState) {
      const rowDelta = dragState.currentRow - dragState.startRow;
      const colDelta = dragState.currentCol - dragState.startCol;
      if (!rowDelta && !colDelta) return null;
      const axis = Math.abs(rowDelta) >= Math.abs(colDelta) ? "row" : "col";
      const sign = Math.sign(axis === "row" ? rowDelta : colDelta) || 1;
      const previousRow = dragState.startRow - (axis === "row" ? sign : 0);
      const previousCol = dragState.startCol - (axis === "col" ? sign : 0);
      const previousValue = data[previousRow]?.[previousCol];
      if (previousValue === undefined) return null;
      const series = inferTableFillSeries(previousValue, dragState.sourceValue, axis);
      return series ? { ...series, axis } : null;
    }

    function inferTableFillSeries(previousValue, sourceValue, axis) {
      const previous = String(previousValue ?? "");
      const source = String(sourceValue ?? "");
      if (!previous || !source || isFormulaCell(source) || isFormulaCell(previous)) return null;
      const previousNumber = Number(previous);
      const sourceNumber = Number(source);
      if (Number.isFinite(previousNumber) && Number.isFinite(sourceNumber)) {
        return { type: "number", step: sourceNumber - previousNumber };
      }
      const previousDate = parseIsoDateOnly(previous);
      const sourceDate = parseIsoDateOnly(source);
      if (previousDate && sourceDate) {
        return { type: "date", stepDays: Math.round((sourceDate.time - previousDate.time) / 86400000) || 1 };
      }
      const prevText = parseTrailingNumberText(previous);
      const sourceText = parseTrailingNumberText(source);
      if (prevText && sourceText && prevText.prefix === sourceText.prefix && prevText.suffix === sourceText.suffix) {
        return {
          type: "text-number",
          prefix: sourceText.prefix,
          suffix: sourceText.suffix,
          step: sourceText.number - prevText.number || (axis === "row" ? 1 : 1),
          decimals: Math.max(prevText.decimals, sourceText.decimals),
        };
      }
      return null;
    }

    function tableFillValue(sourceValue, rowOffset, colOffset, series = null) {
      const text = String(sourceValue ?? "");
      if (!text) return text;
      if (isFormulaCell(text)) return shiftFormulaForFill(text, rowOffset, colOffset);
      if (/[\[\]()`*_]/.test(text)) return text;
      const step = rowOffset || colOffset || 0;
      if (!step) return text;
      const seriesDistance = series?.axis === "row" ? Math.abs(rowOffset) : series?.axis === "col" ? Math.abs(colOffset) : 0;
      if (series && seriesDistance) {
        if (series.type === "number") {
          const base = Number(text);
          return Number.isFinite(base) ? String(roundCoord(base + series.step * seriesDistance)) : text;
        }
        if (series.type === "date") {
          const sourceDate = parseIsoDateOnly(text);
          if (sourceDate) return formatIsoDateOnly(sourceDate.time + series.stepDays * seriesDistance * 86400000);
        }
        if (series.type === "text-number") {
          const parsed = parseTrailingNumberText(text);
          if (parsed && parsed.prefix === series.prefix && parsed.suffix === series.suffix) {
            const next = parsed.number + series.step * seriesDistance;
            return `${parsed.prefix}${formatSteppedNumber(next, series.decimals, parsed.integerWidth)}${parsed.suffix}`;
          }
        }
      }
      const number = Number(text);
      if (Number.isFinite(number) && text.trim() !== "") return String(roundCoord(number + step));
      const parsed = parseTrailingNumberText(text);
      if (!parsed) return text;
      const next = parsed.number + step;
      return `${parsed.prefix}${formatSteppedNumber(next, parsed.decimals, parsed.integerWidth)}${parsed.suffix}`;
    }

    function applyFill(data, dragState, range = tableFillRange(dragState)) {
      if (!dragState || !range) return fillResult(false, 0, "Table fill canceled", "missing-fill-target");
      const rows = Array.isArray(data) ? data : [];
      const startRow = Number(dragState.startRow);
      const startCol = Number(dragState.startCol);
      const minRow = Number(range.minRow);
      const maxRow = Number(range.maxRow);
      const minCol = Number(range.minCol);
      const maxCol = Number(range.maxCol);
      if (![startRow, startCol, minRow, maxRow, minCol, maxCol].every(Number.isFinite)) {
        return fillResult(false, 0, "Table fill canceled", "invalid-fill-target");
      }
      if (minRow === maxRow && minCol === maxCol) {
        return fillResult(false, 0, "Table fill canceled", "single-cell-fill");
      }

      let filled = 0;
      const series = tableFillSeriesContext(rows, dragState);
      for (let row = minRow; row <= maxRow; row += 1) {
        if (!Array.isArray(rows[row])) rows[row] = [];
        for (let col = minCol; col <= maxCol; col += 1) {
          if (row === startRow && col === startCol) continue;
          const nextValue = tableFillValue(
            dragState.sourceValue,
            row - startRow,
            col - startCol,
            series,
          );
          if ((rows[row]?.[col] ?? "") === nextValue) continue;
          rows[row][col] = nextValue;
          filled += 1;
        }
      }

      return fillResult(
        filled > 0,
        filled,
        filled > 0
          ? `Filled ${filled} table cell${filled === 1 ? "" : "s"}`
          : "Table fill unchanged",
        filled > 0 ? null : "unchanged",
      );
    }

    function shiftFormulaForFill(rawFormula, rowOffset, colOffset) {
      if (!rowOffset && !colOffset) return rawFormula;
      const text = String(rawFormula ?? "");
      const { source, offset } = formulaSourceInfo(text);
      const replacements = formulaReferenceTokens(source)
        .map((token) => {
          const shifted = shiftFormulaReferenceToken(token.value, rowOffset, colOffset);
          return shifted ? { start: offset + token.start, end: offset + token.end, text: shifted } : null;
        })
        .filter(Boolean);
      if (!replacements.length) return text;
      return replacements
        .sort((a, b) => b.start - a.start)
        .reduce((next, replacement) => `${next.slice(0, replacement.start)}${replacement.text}${next.slice(replacement.end)}`, text);
    }

    function shiftFormulaReferenceToken(raw, rowOffset, colOffset) {
      const parsed = formulaReferenceTokenParts(raw);
      if (!parsed) return "";
      const nextCol = parsed.cell.colAbsolute ? parsed.cell.col : parsed.cell.col + colOffset;
      const nextRow = parsed.cell.rowAbsolute ? parsed.cell.row : parsed.cell.row + rowOffset;
      if (nextCol < 0 || nextRow < 0) return raw;
      const address = `${parsed.cell.colAbsolute ? "$" : ""}${columnName(nextCol)}${parsed.cell.rowAbsolute ? "$" : ""}${nextRow + 1}`;
      return `${parsed.prefix}${parsed.tableId ? `${parsed.tableId}!` : ""}${address}`;
    }

    function formulaReferenceTokenParts(raw) {
      const text = String(raw || "");
      if (!text || text.startsWith("@")) return null;
      const prefix = text.startsWith("#") ? "#" : "";
      const clean = prefix ? text.slice(1) : text;
      if (prefix && !clean.includes("!")) return null;
      const parts = clean.split("!");
      const hasTableQualifier = parts.length > 1;
      const cellText = hasTableQualifier ? parts.pop() : clean;
      const cell = parseCellAddress(cellText);
      if (!cell) return null;
      return {
        prefix,
        tableId: hasTableQualifier ? parts.join("!") : "",
        cell,
      };
    }

    return {
      tableFillRange,
      tableFillSeriesContext,
      inferTableFillSeries,
      tableFillValue,
      applyFill,
      parseTrailingNumberText,
      parseIsoDateOnly,
      formatIsoDateOnly,
      shiftFormulaForFill,
      shiftFormulaReferenceToken,
      formulaReferenceTokenParts,
    };
  }

  function isFormulaCell(value) {
    return String(value || "").trim().startsWith("=");
  }

  function fillResult(changed, filled, status, reason = null) {
    return {
      changed,
      filled,
      reason,
      status,
      mutation: { changed },
    };
  }

  function parseTrailingNumberText(value) {
    const match = String(value ?? "").match(/^(.*?)(-?\d+(?:\.\d+)?)(\s*)$/);
    if (!match) return null;
    const [, prefix, rawNumber, suffix] = match;
    return {
      prefix,
      suffix,
      number: Number(rawNumber),
      decimals: rawNumber.includes(".") ? rawNumber.split(".")[1].length : 0,
      integerWidth: rawNumber.replace(/^-/, "").split(".")[0].length,
    };
  }

  function formatSteppedNumber(value, decimals = 0, integerWidth = 0) {
    const sign = Number(value) < 0 ? "-" : "";
    const absolute = Math.abs(Number(value) || 0);
    if (decimals) {
      const [integer, fraction] = absolute.toFixed(decimals).split(".");
      return `${sign}${integer.padStart(integerWidth, "0")}.${fraction}`;
    }
    return `${sign}${String(Math.round(absolute)).padStart(integerWidth, "0")}`;
  }

  function parseIsoDateOnly(value) {
    const match = String(value ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const time = Date.UTC(year, month - 1, day);
    const date = new Date(time);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return { year, month, day, time };
  }

  function formatIsoDateOnly(time) {
    const date = new Date(time);
    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      String(date.getUTCDate()).padStart(2, "0"),
    ].join("-");
  }

  function formulaSourceInfo(rawFormula) {
    const raw = String(rawFormula || "");
    const leading = raw.match(/^\s*/)?.[0].length || 0;
    const formulaStart = raw[leading] === "=" ? leading + 1 : leading;
    return { source: raw.slice(formulaStart), offset: formulaStart };
  }

  function formulaReferenceTokens(source) {
    const tokens = [];
    const text = String(source || "");
    let quoted = false;
    let quoteChar = "";
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (quoted) {
        if (char === quoteChar) {
          if (text[index + 1] === quoteChar) {
            index += 1;
          } else {
            quoted = false;
            quoteChar = "";
          }
        }
        continue;
      }
      if (char === "\"" || char === "'") {
        quoted = true;
        quoteChar = char;
        continue;
      }
      const before = text[index - 1] || "";
      if (isReferenceWordChar(before) || before === "$" || before === "!") continue;
      const match = text.slice(index).match(/^#?(?:[A-Za-z0-9_.-]+!)?\$?[A-Z]+\$?[1-9]\d*/i);
      if (!match) continue;
      const value = match[0];
      const after = text[index + value.length] || "";
      if (isReferenceWordChar(after) || after === "$" || after === "!") continue;
      tokens.push({ value, start: index, end: index + value.length });
      index += value.length - 1;
    }
    return tokens;
  }

  function isReferenceWordChar(value) {
    return /[A-Za-z0-9_.-]/.test(value || "");
  }

  function defaultColumnName(index) {
    let n = Number(index) + 1;
    let name = "";
    while (n > 0) {
      const mod = (n - 1) % 26;
      name = String.fromCharCode(65 + mod) + name;
      n = Math.floor((n - mod) / 26);
    }
    return name;
  }

  function defaultParseCellAddress(address) {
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

  function defaultRoundCoord(value) {
    return Math.round((Number(value) || 0) * 1000) / 1000;
  }

  return { createTableFill };
});
