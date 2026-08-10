(function initTableFormulaEngine(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableFormulaEngine = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableFormulaEngineModule() {
  const RangeValueStateModule = typeof globalThis !== "undefined" ? globalThis.TOMCRangeValueState : null;

  function fallbackTableDataForNode(node = {}) {
    return Array.isArray(node.data) ? node.data : [[""]];
  }

  function fallbackTableColumnCount(data = []) {
    return Math.max(1, ...data.map((row) => Array.isArray(row) ? row.length : 0));
  }

  function fallbackParseCellAddress(address) {
    const match = String(address || "").replace(/\$/g, "").match(/^([A-Z]+)([1-9]\d*)$/i);
    if (!match) return null;
    let col = 0;
    match[1].toUpperCase().split("").forEach((char) => {
      col = col * 26 + char.charCodeAt(0) - 64;
    });
    return { row: Number(match[2]) - 1, col: col - 1 };
  }

  function fallbackCellAddress(row, col) {
    let index = Number(col) + 1;
    let label = "";
    while (index > 0) {
      const rem = (index - 1) % 26;
      label = String.fromCharCode(65 + rem) + label;
      index = Math.floor((index - 1) / 26);
    }
    return `${label}${Number(row) + 1}`;
  }

  function createTableFormulaEngine(options = {}) {
    const tableDataForNode = typeof options.tableDataForNode === "function" ? options.tableDataForNode : fallbackTableDataForNode;
    const tableColumnCount = typeof options.tableColumnCount === "function" ? options.tableColumnCount : fallbackTableColumnCount;
    const parseCellAddress = typeof options.parseCellAddress === "function" ? options.parseCellAddress : fallbackParseCellAddress;
    const cellAddress = typeof options.cellAddress === "function" ? options.cellAddress : fallbackCellAddress;
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : (value) => Math.round(Number(value) || 0);
    const pluginOutputRegistry = options.pluginOutputRegistry || null;

    function createFormulaContext(layout) {
      const tables = new Map();
      const nodeValues = new Map();
      const pluginOutputs = new Map();
      if (pluginOutputRegistry?.rebuild && pluginOutputRegistry?.addresses && pluginOutputRegistry?.resolve) {
        pluginOutputRegistry.rebuild(layout?.nodes || []);
        pluginOutputRegistry.addresses().forEach((address) => {
          const output = pluginOutputRegistry.resolve(address);
          if (output && output.value !== undefined) pluginOutputs.set(address, output.value);
        });
      }
      (layout?.nodes || []).forEach((node) => {
        if (node.type === "table") {
          tables.set(node.id, {
            id: node.id,
            data: tableDataForNode(node),
          });
          return;
        }
        const value = extractNodeNumericValue(node);
        if (value !== null) nodeValues.set(node.id, value);
      });
      return { tables, nodeValues, pluginOutputs, cache: new Map(), evaluating: new Set() };
    }

    function extractNodeNumericValue(node) {
      if (!node || node.type === "origin") return null;
      const text = String(node.content || node.label || "").replace(/<[^>]*>/g, " ");
      const rangeToken = RangeValueStateModule?.findRangeTokens?.(text)?.[0];
      if (rangeToken?.range?.ok) {
        const rangeValue = RangeValueStateModule.selectedRangeValue(rangeToken.range);
        if (Number.isFinite(rangeValue)) return rangeValue;
      }
      const match = text.match(/[-+]?\d+(?:[.,]\d+)?/);
      if (!match) return null;
      const value = Number(match[0].replace(",", "."));
      return Number.isFinite(value) ? value : null;
    }

    function isFormulaCell(value) {
      return String(value || "").trim().startsWith("=");
    }

    function evaluateCellDisplay(tableId, rowIndex, colIndex, rawValue, context) {
      if (RangeValueStateModule?.isRangeToken?.(rawValue)) return { display: RangeValueStateModule.formatDisplayValue(rawValue) };
      if (!isFormulaCell(rawValue)) return { display: rawValue || "" };
      try {
        const value = evaluateFormula(rawValue, tableId, context);
        return { display: formatFormulaValue(value) };
      } catch (error) {
        return { display: formulaErrorLabel(error), error: error.message || "Formula error" };
      }
    }

    function tableDisplayDataForNode(node, context) {
      const data = tableDataForNode(node);
      return data.map((row, rowIndex) =>
        row.map((cell, colIndex) => evaluateCellDisplay(node.id, rowIndex, colIndex, cell, context).display),
      );
    }

    function formatFormulaValue(value) {
      if (Array.isArray(value)) return value.map(formatFormulaValue).join(", ");
      if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new Error("Bad number");
        return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(6)));
      }
      if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
      if (value === null || value === undefined) return "";
      return String(value);
    }

    function formulaErrorLabel(error) {
      const message = String(error?.message || "");
      if (/cycle/i.test(message)) return "#CYCLE!";
      if (/ref|missing|range/i.test(message)) return "#REF!";
      if (/divide/i.test(message)) return "#DIV/0!";
      return "#VALUE!";
    }

    function evaluateFormula(rawFormula, currentTableId, context) {
      if (!context) throw new Error("Missing formula context");
      const parser = new FormulaParser(String(rawFormula || "").trim().replace(/^=/, ""), currentTableId, context);
      const value = parser.parse();
      return Array.isArray(value) ? numericValues(value).reduce((sum, item) => sum + item, 0) : value;
    }

    function cellValue(tableId, rowIndex, colIndex, context) {
      const table = context?.tables.get(tableId);
      if (!table) throw new Error(`Missing table ${tableId}`);
      if (!table.data[rowIndex] || colIndex < 0 || colIndex >= tableColumnCount(table.data)) throw new Error(`Bad reference ${tableId}!${cellAddress(rowIndex, colIndex)}`);
      const raw = table.data[rowIndex]?.[colIndex] ?? "";
      const key = `${tableId}!${rowIndex}:${colIndex}`;
      if (!isFormulaCell(raw)) return coerceFormulaValue(raw);
      if (context.cache.has(key)) return context.cache.get(key);
      if (context.evaluating.has(key)) throw new Error("Formula cycle");
      context.evaluating.add(key);
      try {
        const value = evaluateFormula(raw, tableId, context);
        context.cache.set(key, value);
        return value;
      } finally {
        context.evaluating.delete(key);
      }
    }

    function coerceFormulaValue(value) {
      const text = String(value ?? "").trim();
      if (!text) return 0;
      if (RangeValueStateModule?.isRangeToken?.(text)) return RangeValueStateModule.selectedRangeValue(text);
      const number = Number(text.replace(",", "."));
      if (Number.isFinite(number)) return number;
      return text;
    }

    function numericValues(values) {
      return values
        .flat(Infinity)
        .map((value) => (typeof value === "number" ? value : Number(String(value).replace(",", "."))))
        .filter((value) => Number.isFinite(value));
    }

    function resolveCellReference(reference, currentTableId, context) {
      const rawReference = String(reference || "");
      if (rawReference.startsWith("#")) {
        const clean = rawReference.slice(1);
        const outputAddress = `#${clean}`;
        if (context?.pluginOutputs?.has(outputAddress)) return context.pluginOutputs.get(outputAddress);
        const pluginOutput = pluginOutputRegistry?.resolve?.(outputAddress);
        if (pluginOutput && pluginOutput.value !== undefined) return pluginOutput.value;
        if (clean.includes("!")) {
          const [tableId, address] = clean.split("!");
          const parsed = parseCellAddress(address);
          if (!parsed) throw new Error(`Bad reference ${reference}`);
          return cellValue(tableId, parsed.row, parsed.col, context);
        }
        if (context?.nodeValues.has(clean)) return context.nodeValues.get(clean);
        throw new Error(`Bad reference ${reference}`);
      }
      if (String(reference || "").startsWith("@")) {
        const nodeId = String(reference).slice(1);
        if (context?.nodeValues.has(nodeId)) return context.nodeValues.get(nodeId);
        throw new Error(`Bad reference ${reference}`);
      }
      if (!String(reference || "").includes("!") && context?.nodeValues.has(reference) && !parseCellAddress(reference)) {
        return context.nodeValues.get(reference);
      }
      const parts = String(reference || "").split("!");
      const tableId = parts.length > 1 ? parts[0] : currentTableId;
      const address = parts.length > 1 ? parts[1] : parts[0];
      const parsed = parseCellAddress(address);
      if (!parsed) {
        if (context?.nodeValues.has(reference)) return context.nodeValues.get(reference);
        throw new Error(`Bad reference ${reference}`);
      }
      return cellValue(tableId, parsed.row, parsed.col, context);
    }

    function resolveCellRange(startRef, endRef, currentTableId, context) {
      const start = parseQualifiedCellReference(startRef, currentTableId);
      const end = parseQualifiedCellReference(endRef, start.tableId);
      if (!start || !end || start.tableId !== end.tableId) throw new Error("Bad range");
      const rowMin = Math.min(start.row, end.row);
      const rowMax = Math.max(start.row, end.row);
      const colMin = Math.min(start.col, end.col);
      const colMax = Math.max(start.col, end.col);
      const values = [];
      const matrix = [];
      for (let row = rowMin; row <= rowMax; row += 1) {
        const matrixRow = [];
        for (let col = colMin; col <= colMax; col += 1) {
          const value = cellValue(start.tableId, row, col, context);
          values.push(value);
          matrixRow.push(value);
        }
        matrix.push(matrixRow);
      }
      values.matrix = matrix;
      return values;
    }

    function parseQualifiedCellReference(reference, currentTableId) {
      const parts = String(reference || "").split("!");
      const tableId = parts.length > 1 ? parts[0].replace(/^#/, "") : currentTableId;
      const address = parts.length > 1 ? parts[1] : parts[0];
      const parsed = parseCellAddress(address);
      return parsed ? { tableId, row: parsed.row, col: parsed.col } : null;
    }

    class FormulaParser {
      constructor(source, currentTableId, context) {
        this.tokens = tokenizeFormula(source);
        this.index = 0;
        this.currentTableId = currentTableId;
        this.context = context;
      }

      parse() {
        const value = this.parseExpression();
        if (!this.is("eof")) throw new Error("Unexpected token");
        return value;
      }

      parseExpression() {
        return this.parseComparison();
      }

      parseComparison() {
        let left = this.parseAdditive();
        while (this.match("operator", ">") || this.match("operator", "<") || this.match("operator", ">=") || this.match("operator", "<=") || this.match("operator", "=") || this.match("operator", "<>")) {
          const operator = this.previous().value;
          const right = this.parseAdditive();
          left = compareFormulaValues(left, right, operator);
        }
        return left;
      }

      parseAdditive() {
        let left = this.parseMultiplicative();
        while (this.match("operator", "+") || this.match("operator", "-")) {
          const operator = this.previous().value;
          const right = this.parseMultiplicative();
          left = operator === "+" ? scalarValue(left) + scalarValue(right) : scalarValue(left) - scalarValue(right);
        }
        return left;
      }

      parseMultiplicative() {
        let left = this.parsePower();
        while (this.match("operator", "*") || this.match("operator", "/")) {
          const operator = this.previous().value;
          const right = this.parsePower();
          if (operator === "/" && scalarValue(right) === 0) throw new Error("Divide by zero");
          left = operator === "*" ? scalarValue(left) * scalarValue(right) : scalarValue(left) / scalarValue(right);
        }
        return left;
      }

      parsePower() {
        let left = this.parseUnary();
        while (this.match("operator", "^")) {
          left = scalarValue(left) ** scalarValue(this.parseUnary());
        }
        return left;
      }

      parseUnary() {
        if (this.match("operator", "+")) return scalarValue(this.parseUnary());
        if (this.match("operator", "-")) return -scalarValue(this.parseUnary());
        return this.parsePrimary();
      }

      parsePrimary() {
        if (this.match("number")) return Number(this.previous().value);
        if (this.match("string")) return this.previous().value;
        if (this.match("range")) return RangeValueStateModule ? RangeValueStateModule.rangeValues(this.previous().value) : [];
        if (this.match("identifier")) {
          const identifier = this.previous().value;
          if (this.match("paren", "(")) return this.parseFunctionCall(identifier);
          if (this.match("colon")) {
            const end = this.consume("identifier", "Expected range end").value;
            return resolveCellRange(identifier, end, this.currentTableId, this.context);
          }
          return resolveCellReference(identifier, this.currentTableId, this.context);
        }
        if (this.match("paren", "(")) {
          const value = this.parseExpression();
          this.consume("paren", "Expected closing parenthesis", ")");
          return value;
        }
        throw new Error("Expected value");
      }

      parseFunctionCall(name) {
        const args = [];
        if (!this.check("paren", ")")) {
          do {
            args.push(this.parseExpression());
          } while (this.match("comma"));
        }
        this.consume("paren", "Expected closing parenthesis", ")");
        return applyFormulaFunction(name, args);
      }

      match(type, value) {
        if (!this.check(type, value)) return false;
        this.index += 1;
        return true;
      }

      consume(type, message, value) {
        if (this.check(type, value)) {
          this.index += 1;
          return this.previous();
        }
        throw new Error(message);
      }

      check(type, value) {
        const token = this.tokens[this.index];
        if (!token || token.type !== type) return false;
        return value === undefined || token.value === value;
      }

      is(type) {
        return this.tokens[this.index]?.type === type;
      }

      previous() {
        return this.tokens[this.index - 1];
      }
    }

    function tokenizeFormula(source) {
      const tokens = [];
      let i = 0;
      const pushToken = (type, value, start, end = i) => tokens.push({ type, value, start, end });
      while (i < source.length) {
        const char = source[i];
        if (/\s/.test(char)) {
          i += 1;
          continue;
        }
        const two = source.slice(i, i + 2);
        if ([">=", "<=", "<>"].includes(two)) {
          const start = i;
          i += 2;
          pushToken("operator", two, start, i);
          continue;
        }
        if ("+-*/^%=<>".includes(char)) {
          const start = i;
          i += 1;
          pushToken("operator", char, start, i);
          continue;
        }
        if (char === "(" || char === ")") {
          const start = i;
          i += 1;
          pushToken("paren", char, start, i);
          continue;
        }
        if (char === "," || char === ";") {
          const start = i;
          i += 1;
          pushToken("comma", char, start, i);
          continue;
        }
        if (char === ":") {
          const start = i;
          i += 1;
          pushToken("colon", char, start, i);
          continue;
        }
        if (char === "[") {
          const start = i;
          const literalRange = source.slice(i).match(/^\[\s*[-+]?\d+(?:[.,]\d+)?\s*;\s*[-+]?\d+(?:[.,]\d+)?\s*(?:\|\s*[-+]?\d+(?:[.,]\d+)?)?\s*(?:=\s*[-+]?\d+(?:[.,]\d+)?)?\s*\]/);
          if (!literalRange) throw new Error("Bad range");
          i += literalRange[0].length;
          pushToken("range", literalRange[0], start, i);
          continue;
        }
        if (char === "\"" || char === "'") {
          const start = i;
          const quote = char;
          let value = "";
          i += 1;
          while (i < source.length) {
            const next = source[i];
            if (next === "\\") {
              value += source[i + 1] || "";
              i += 2;
              continue;
            }
            if (next === quote) break;
            value += next;
            i += 1;
          }
          if (source[i] !== quote) throw new Error("Unclosed string");
          i += 1;
          pushToken("string", value, start, i);
          continue;
        }
        if (char === "@") {
          const start = i;
          const ref = source.slice(i).match(/^@[A-Za-z_][A-Za-z0-9_-]*/);
          if (!ref) throw new Error("Bad reference");
          i += ref[0].length;
          pushToken("identifier", ref[0], start, i);
          continue;
        }
        if (char === "#") {
          const start = i;
          const ref = source.slice(i).match(/^#[A-Za-z_][A-Za-z0-9_-]*(?:(?:!\$?[A-Za-z]+\$?[1-9]\d*)|\.[A-Za-z_$][A-Za-z0-9_$-]*)?/);
          if (!ref) throw new Error("Bad reference");
          i += ref[0].length;
          pushToken("identifier", ref[0], start, i);
          continue;
        }
        const number = source.slice(i).match(/^\d+(?:[.,]\d+)?/);
        if (number) {
          const start = i;
          i += number[0].length;
          pushToken("number", number[0].replace(",", "."), start, i);
          continue;
        }
        const identifier = source.slice(i).match(/^(?:(?:[A-Za-z_][A-Za-z0-9_-]*!)?\$?[A-Za-z]+\$?[1-9]\d*|[A-Za-z_][A-Za-z0-9_]*)/);
        if (identifier) {
          const start = i;
          i += identifier[0].length;
          pushToken("identifier", identifier[0], start, i);
          continue;
        }
        throw new Error(`Unexpected "${char}"`);
      }
      pushToken("eof", "", source.length, source.length);
      return tokens;
    }

    function scalarValue(value) {
      if (Array.isArray(value)) return numericValues(value).reduce((sum, item) => sum + item, 0);
      if (typeof value === "number") return value;
      const number = Number(String(value).replace(",", "."));
      return Number.isFinite(number) ? number : 0;
    }

    function compareFormulaValues(left, right, operator) {
      const a = scalarValue(left);
      const b = scalarValue(right);
      if (operator === ">") return a > b;
      if (operator === "<") return a < b;
      if (operator === ">=") return a >= b;
      if (operator === "<=") return a <= b;
      if (operator === "<>") return a !== b;
      return a === b;
    }

    function applyFormulaFunction(name, args) {
      const fn = String(name || "").toUpperCase();
      const values = numericValues(args);
      if (fn === "SUM") return values.reduce((sum, item) => sum + item, 0);
      if (fn === "AVERAGE") return values.length ? values.reduce((sum, item) => sum + item, 0) / values.length : 0;
      if (fn === "COUNT") return values.length;
      if (fn === "COUNTA") return args.flat(Infinity).filter((item) => item !== null && item !== undefined && String(item).trim() !== "").length;
      if (fn === "MIN") return values.length ? Math.min(...values) : 0;
      if (fn === "MAX") return values.length ? Math.max(...values) : 0;
      if (fn === "ROUND") return Number(scalarValue(args[0] || 0).toFixed(Math.max(0, scalarValue(args[1] || 0))));
      if (fn === "ABS") return Math.abs(scalarValue(args[0] || 0));
      if (fn === "IF") return scalarValue(args[0]) ? args[1] ?? 0 : args[2] ?? 0;
      if (fn === "AND") return args.every((item) => Boolean(scalarValue(item)));
      if (fn === "OR") return args.some((item) => Boolean(scalarValue(item)));
      if (fn === "VLOOKUP") return vlookupFormula(args);
      throw new Error(`Unsupported function ${name}`);
    }

    function vlookupFormula(args) {
      const lookup = args[0];
      const range = args[1];
      const column = Math.max(1, roundCoord(scalarValue(args[2] || 1))) - 1;
      const matrix = Array.isArray(range?.matrix) ? range.matrix : null;
      if (!matrix) throw new Error("VLOOKUP needs a range");
      const lookupText = String(lookup).toLowerCase();
      const row = matrix.find((items) => String(items[0]).toLowerCase() === lookupText);
      if (!row || column >= row.length) throw new Error("Bad reference");
      return row[column];
    }

    return {
      createFormulaContext,
      extractNodeNumericValue,
      isFormulaCell,
      evaluateCellDisplay,
      tableDisplayDataForNode,
      formatFormulaValue,
      formulaErrorLabel,
      evaluateFormula,
      cellValue,
      resolveCellReference,
      resolveCellRange,
      tokenizeFormula,
    };
  }

  return {
    createTableFormulaEngine,
  };
});
