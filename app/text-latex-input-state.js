(function initTextLatexInputModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTextLatexInput = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTextLatexInputModule() {
  function latexFromBracketedText(value) {
    const text = String(value || "").trim();
    if (text.length < 3 || !text.startsWith("[") || !text.endsWith("]")) {
      return { latex: "", matched: false };
    }
    const latex = text.slice(1, -1).trim();
    return latex ? { latex, matched: true } : { latex: "", matched: false };
  }

  return {
    latexFromBracketedText,
  };
});
