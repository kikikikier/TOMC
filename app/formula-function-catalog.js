(function initFormulaFunctionCatalogModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFormulaFunctionCatalog = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createFormulaFunctionCatalogModule() {
  const FUNCTION_TIPS = [
    { syntax: "SUM(range)", name: "SUM", label: "sum cells", args: ["value 1", "value 2", "..."], details: "Add numbers, cells, or ranges. Separate values with comma or semicolon." },
    { syntax: "AVERAGE(range)", name: "AVERAGE", label: "average", args: ["value 1", "value 2", "..."], details: "Average numbers, cells, or ranges." },
    { syntax: "COUNT(range)", name: "COUNT", label: "count numbers", args: ["value 1", "value 2", "..."], details: "Count numeric values." },
    { syntax: "COUNTA(range)", name: "COUNTA", label: "count filled", args: ["value 1", "value 2", "..."], details: "Count non-empty values." },
    { syntax: "MIN(range)", name: "MIN", label: "minimum", args: ["value 1", "value 2", "..."], details: "Return the smallest numeric value." },
    { syntax: "MAX(range)", name: "MAX", label: "maximum", args: ["value 1", "value 2", "..."], details: "Return the largest numeric value." },
    { syntax: "IF(test, yes, no)", name: "IF", label: "branch", args: ["test", "yes", "no"], details: "Choose a value from a condition." },
    { syntax: "AND(a, b)", name: "AND", label: "all true", args: ["condition 1", "condition 2", "..."], details: "TRUE only when every condition is true." },
    { syntax: "OR(a, b)", name: "OR", label: "any true", args: ["condition 1", "condition 2", "..."], details: "TRUE when any condition is true." },
    { syntax: "VLOOKUP(\"ARPU\", #assumptions!A2:B6, 2)", name: "VLOOKUP", label: "lookup", args: ["lookup value", "range", "column"], details: "Find a value in the first range column and return another column." },
    { syntax: "ROUND(value, digits)", name: "ROUND", label: "round", args: ["value", "digits"], details: "Round a number to a fixed number of digits." },
    { syntax: "ABS(value)", name: "ABS", label: "absolute", args: ["value"], details: "Return the value without a negative sign." },
  ];
  const REFERENCE_TIPS = [
    { syntax: "A1", label: "same table" },
    { syntax: "#table!A1", label: "other table" },
    { syntax: "#note", label: "board value" },
  ];

  function cloneTip(tip) {
    if (!tip) return null;
    const copy = { ...tip };
    if (Array.isArray(tip.args)) copy.args = [...tip.args];
    return copy;
  }

  function normalizeName(value) {
    return String(value || "").trim().toUpperCase();
  }

  function nameFromSyntax(syntax) {
    const match = String(syntax || "").trim().match(/^([A-Za-z_][A-Za-z0-9_]*)\(/);
    return match ? match[1].toUpperCase() : "";
  }

  function createFormulaFunctionCatalog() {
    const tipsByName = new Map(FUNCTION_TIPS.map((item) => [item.name, item]));

    function functionTips() {
      return FUNCTION_TIPS.map(cloneTip);
    }

    function referenceTips() {
      return REFERENCE_TIPS.map(cloneTip);
    }

    function helpItems() {
      return [...functionTips(), ...referenceTips()];
    }

    function tipByName(name) {
      return cloneTip(tipsByName.get(normalizeName(name)));
    }

    function argumentContext(value, caretIndex = String(value || "").length) {
      const text = String(value || "");
      if (!text.trimStart().startsWith("=")) return null;
      const caret = Math.max(0, Math.min(Number(caretIndex) || 0, text.length));
      const before = text.slice(0, caret);
      const stack = [];
      for (let index = 0; index < before.length; index += 1) {
        const char = before[index];
        if (char === "\"" || char === "'") {
          const quote = char;
          index += 1;
          while (index < before.length && before[index] !== quote) {
            if (before[index] === "\\") index += 1;
            index += 1;
          }
          continue;
        }
        if (/[A-Za-z_]/.test(char)) {
          let end = index + 1;
          while (end < before.length && /[A-Za-z0-9_]/.test(before[end])) end += 1;
          const name = before.slice(index, end).toUpperCase();
          if (before[end] === "(") {
            stack.push({ name, argIndex: 0 });
            index = end;
            continue;
          }
          index = end - 1;
          continue;
        }
        if ((char === "," || char === ";") && stack.length) {
          stack[stack.length - 1].argIndex += 1;
          continue;
        }
        if (char === ")" && stack.length) stack.pop();
      }
      const current = stack[stack.length - 1];
      return current && tipsByName.has(current.name) ? { ...current } : null;
    }

    return {
      argumentContext,
      functionTips,
      helpItems,
      nameFromSyntax,
      referenceTips,
      tipByName,
    };
  }

  return { createFormulaFunctionCatalog };
});
