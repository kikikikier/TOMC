(function attachMathVariableLinks(root) {
  function columnName(index) {
    let value = Math.max(0, Number(index) || 0) + 1;
    let name = "";
    while (value > 0) {
      const remainder = (value - 1) % 26;
      name = String.fromCharCode(65 + remainder) + name;
      value = Math.floor((value - 1) / 26);
    }
    return name;
  }

  function cellAddress(rowIndex, colIndex) {
    return `${columnName(colIndex)}${Math.max(0, Number(rowIndex) || 0) + 1}`;
  }

  function tableSelectionReference(selection = {}) {
    const tableId = String(selection.tableId || "").trim();
    const range = selection.range || {};
    if (!tableId) return "";
    const minRow = Number(range.minRow);
    const maxRow = Number(range.maxRow);
    const minCol = Number(range.minCol);
    const maxCol = Number(range.maxCol);
    if (![minRow, maxRow, minCol, maxCol].every(Number.isFinite)) return "";
    const start = cellAddress(minRow, minCol);
    const end = cellAddress(maxRow, maxCol);
    return start === end ? `#${tableId}!${start}` : `#${tableId}!${start}:${end}`;
  }

  function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function replaceTomcVariableReference(source, variableLabel, reference) {
    const label = String(variableLabel || "").trim();
    const nextReference = String(reference || "").trim();
    const content = String(source || "");
    if (!label || !nextReference) return { content, changed: false };

    const shorthand = new RegExp(`\\?(${escapeRegExp(label)})(?:=#[A-Za-z][A-Za-z0-9_-]*![A-Z]+[0-9]+(?::[A-Z]+[0-9]+)?)?`, "g");
    const legacy = new RegExp(`([?\\u00a7])\\{\\s*(${escapeRegExp(label)})(?:\\s*=\\s*[^}\\n]{0,160})?\\s*\\}`, "g");
    let changed = false;

    const withShorthand = content.replace(shorthand, (match, matchedLabel, offset, full) => {
      if (changed) return match;
      const previous = full[offset - 1] || "";
      const next = full[offset + match.length] || "";
      if (/[A-Za-z0-9_\\]/.test(previous) || /[A-Za-z0-9_]/.test(next)) return match;
      changed = true;
      return `?${matchedLabel}=${nextReference}`;
    });
    if (changed) return { content: withShorthand, changed: true };

    const withLegacy = content.replace(legacy, (match, prefix, matchedLabel) => {
      if (changed) return match;
      changed = true;
      return `${prefix}{${matchedLabel}=${nextReference}}`;
    });
    return { content: withLegacy, changed };
  }

  function variableBindingPattern() {
    return /\?([A-Za-z][A-Za-z0-9_]{0,79})=(#[A-Za-z][A-Za-z0-9_-]*![A-Z]+[0-9]+(?::[A-Z]+[0-9]+)?)/g;
  }

  function stripTomcVariableReferences(source) {
    return String(source || "")
      .replace(variableBindingPattern(), "?$1")
      .replace(/([?\u00a7])\{\s*([A-Za-z][A-Za-z0-9_]{0,79})\s*=\s*[^}\n]{0,160}\s*\}/g, "?$2");
  }

  function extractTomcVariableBindings(source) {
    const bindings = [];
    const seen = new Set();
    String(source || "").replace(variableBindingPattern(), (_match, label, reference) => {
      if (!seen.has(label)) {
        seen.add(label);
        bindings.push({ label, reference });
      }
      return _match;
    });
    return bindings;
  }

  function normalizeMathExpression(expression) {
    return String(expression || "")
      .replace(/\\left|\\right/g, "")
      .replace(/\\times|\\cdot|×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/\s+/g, "");
  }

  function splitEquation(source) {
    const cleaned = stripTomcVariableReferences(source);
    let depth = 0;
    for (let index = 0; index < cleaned.length; index += 1) {
      const char = cleaned[index];
      if (char === "(" || char === "{" || char === "[") depth += 1;
      else if (char === ")" || char === "}" || char === "]") depth = Math.max(0, depth - 1);
      else if (char === "=" && depth === 0) {
        return {
          left: cleaned.slice(0, index),
          right: cleaned.slice(index + 1),
        };
      }
    }
    return null;
  }

  function isBareVariableExpression(expression, label) {
    return normalizeMathExpression(expression) === `?${label}`;
  }

  function expressionMentionsVariable(expression, label) {
    return new RegExp(`\\?${escapeRegExp(label)}(?![A-Za-z0-9_])`).test(normalizeMathExpression(expression));
  }

  function safeEvaluateMathExpression(expression, valuesByVariable = {}) {
    const missing = [];
    let jsExpression = normalizeMathExpression(expression)
      .replace(/\?([A-Za-z][A-Za-z0-9_]{0,79})/g, (_match, label) => {
        const value = valuesByVariable[label];
        const number = Number(String(value ?? "").replace(",", "."));
        if (!Number.isFinite(number)) {
          missing.push(label);
          return "0";
        }
        return String(number);
      })
      .replace(/\^/g, "**");
    if (missing.length) {
      return { ok: false, reason: `missing:${missing.join(",")}` };
    }
    if (!/^[0-9+\-*/().\s*]+$/.test(jsExpression)) {
      return { ok: false, reason: "unsupported-expression" };
    }
    try {
      const value = Function(`"use strict"; return (${jsExpression});`)();
      return Number.isFinite(Number(value))
        ? { ok: true, value: Number(value) }
        : { ok: false, reason: "non-finite" };
    } catch (error) {
      return { ok: false, reason: error?.message || "bad-expression" };
    }
  }

  function solveTomcVariableBinding(source, targetLabel, valuesByVariable = {}) {
    const label = String(targetLabel || "").trim();
    if (!label) return { ok: false, reason: "missing-target" };
    const equation = splitEquation(source);
    if (!equation) return { ok: false, reason: "no-equation" };
    const leftIsTarget = isBareVariableExpression(equation.left, label);
    const rightIsTarget = isBareVariableExpression(equation.right, label);
    if (leftIsTarget === rightIsTarget) return { ok: false, reason: "target-not-explicit" };
    const expression = leftIsTarget ? equation.right : equation.left;
    if (expressionMentionsVariable(expression, label)) return { ok: false, reason: "recursive-target" };
    const evaluated = safeEvaluateMathExpression(expression, valuesByVariable);
    return evaluated.ok
      ? { ok: true, value: evaluated.value, expression: normalizeMathExpression(expression) }
      : evaluated;
  }

  const api = {
    cellAddress,
    tableSelectionReference,
    replaceTomcVariableReference,
    stripTomcVariableReferences,
    extractTomcVariableBindings,
    solveTomcVariableBinding,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TomcMathVariableLinks = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
