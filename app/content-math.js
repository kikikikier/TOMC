(function initTomcContentMath(root, factory) {
  const moduleValue = factory(root);
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCContentMath = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTomcContentMath(root) {
  const greek = {
    "\\alpha": "α",
    "\\beta": "β",
    "\\gamma": "γ",
    "\\delta": "δ",
    "\\epsilon": "ε",
    "\\theta": "θ",
    "\\lambda": "λ",
    "\\mu": "μ",
    "\\pi": "π",
    "\\sigma": "σ",
    "\\phi": "φ",
    "\\omega": "ω",
    "\\Delta": "Δ",
    "\\Theta": "Θ",
    "\\Lambda": "Λ",
    "\\Pi": "Π",
    "\\Sigma": "Σ",
    "\\Phi": "Φ",
    "\\Omega": "Ω",
  };

  function renderInlineEscapedText(escapedText) {
    return replaceInlineMath(String(escapedText || ""), (latex) => renderLatex(latex, false));
  }

  function renderBlock(latex) {
    return renderLatex(latex, true);
  }

  function renderLatex(latex, displayMode = false) {
    const source = String(latex || "").trim();
    const modeClass = displayMode ? "math-block" : "math-inline";
    const data = escapeAttr(source);
    if (!source) return displayMode ? `<div class="${modeClass}" data-latex=""></div>` : "";

    const katex = root?.katex;
    if (katex?.renderToString && !extractVariables(source).length) {
      try {
        const html = katex.renderToString(source, {
          displayMode,
          throwOnError: false,
          strict: "ignore",
          trust: false,
          macros: {},
        });
        return displayMode
          ? `<div class="${modeClass}" data-latex="${data}">${html}</div>`
          : `<span class="${modeClass}" data-latex="${data}">${html}</span>`;
      } catch (error) {
        return fallbackLatex(source, displayMode, error?.message || "");
      }
    }

    return fallbackLatex(source, displayMode, "");
  }

  function replaceInlineMath(text, renderer) {
    let output = "";
    let cursor = 0;
    while (cursor < text.length) {
      const start = findNextUnescapedDelimiter(text, "\\(", cursor);
      if (start < 0) {
        output += text.slice(cursor);
        break;
      }
      const end = findNextUnescapedDelimiter(text, "\\)", start + 2);
      if (end < 0) {
        output += text.slice(cursor);
        break;
      }
      const raw = text.slice(start + 2, end);
      const latex = unescapeHtml(raw).trim();
      if (!latex) {
        output += text.slice(cursor, end + 2);
        cursor = end + 2;
        continue;
      }
      output += text.slice(cursor, start);
      output += renderer(latex);
      cursor = end + 2;
    }
    return output;
  }

  function findNextUnescapedDelimiter(text, delimiter, start) {
    for (let index = start; index < text.length; index += 1) {
      if (text.slice(index, index + delimiter.length) === delimiter) return index;
    }
    return -1;
  }

  function fallbackLatex(source, displayMode, errorMessage) {
    const modeClass = displayMode ? "math-block" : "math-inline";
    const errorClass = errorMessage ? " math-error" : "";
    const data = escapeAttr(source);
    const title = errorMessage ? ` title="${escapeAttr(errorMessage)}"` : "";
    const inner = fallbackLatexHtml(source);
    return displayMode
      ? `<div class="${modeClass}${errorClass}" data-latex="${data}"${title}>${inner}</div>`
      : `<span class="${modeClass}${errorClass}" data-latex="${data}"${title}>${inner}</span>`;
  }

  function fallbackLatexHtml(source) {
    const variables = [];
    const editableNumbers = collectEditableNumbers(source);
    let html = escapeHtml(replaceTomcVariables(String(source || ""), (match, label, reference) => {
      const token = `\uE200${variables.length}\uE201`;
      variables.push(mathVariableHtml(label, reference || ""));
      return token;
    }));
    html = html.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_match, top, bottom) => (
      `<span class="math-frac"><span>${top}</span><span>${bottom}</span></span>`
    ));
    html = html.replace(/\\sqrt\{([^{}]+)\}/g, (_match, value) => (
      `<span class="math-root"><span class="math-root-mark">√</span><span class="math-root-body">${value}</span></span>`
    ));
    html = html.replace(/([A-Za-z0-9)\]}])\^\{([^{}]+)\}/g, "$1<sup>$2</sup>");
    html = html.replace(/([A-Za-z0-9)\]}])_\{([^{}]+)\}/g, "$1<sub>$2</sub>");
    html = html.replace(/([A-Za-z0-9)\]}])\^([A-Za-z0-9+\-]+)/g, "$1<sup>$2</sup>");
    html = html.replace(/([A-Za-z0-9)\]}])_([A-Za-z0-9+\-]+)/g, "$1<sub>$2</sub>");
    Object.entries(greek).forEach(([command, symbol]) => {
      html = html.replace(new RegExp(escapeRegExp(command), "g"), symbol);
    });
    html = wrapEditableNumbers(html, editableNumbers);
    return html.replace(/\uE200(\d+)\uE201/g, (_match, index) => variables[Number(index)] || "");
  }

  function extractVariables(source) {
    return collectTomcVariables(String(source || ""));
  }

  function extractVariablesFromMarkdown(markdown) {
    const variables = [];
    collectMathSegments(String(markdown || "")).forEach((segment) => {
      variables.push(...extractVariables(segment));
    });
    return variables;
  }

  function collectMathSegments(markdown) {
    const segments = [];
    replaceInlineMath(markdown, (latex) => {
      segments.push(latex);
      return "";
    });

    let inBlock = false;
    let block = [];
    String(markdown || "").split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!inBlock && trimmed.startsWith("$$")) {
        const after = trimmed.slice(2).trim();
        if (after.endsWith("$$") && after.length > 2) {
          segments.push(after.slice(0, -2).trim());
          return;
        }
        inBlock = true;
        block = after ? [after] : [];
        return;
      }
      if (inBlock && trimmed.endsWith("$$")) {
        const before = trimmed.slice(0, -2).trim();
        if (before) block.push(before);
        segments.push(block.join("\n"));
        inBlock = false;
        block = [];
        return;
      }
      if (inBlock) block.push(line);
    });
    return segments;
  }

  function replaceTomcVariables(source, replacer) {
    const variables = collectTomcVariables(source);
    let output = "";
    let cursor = 0;
    variables.forEach((variable) => {
      output += source.slice(cursor, variable.start);
      output += replacer(variable.raw, variable.label, variable.reference, variable.start);
      cursor = variable.end;
    });
    return output + source.slice(cursor);
  }

  function collectTomcVariables(source) {
    const matches = [];
    collectLegacyVariableMatches(source, matches);
    collectShorthandVariableMatches(source, matches);
    matches.sort((a, b) => a.start - b.start || b.end - a.end);
    const accepted = [];
    let cursor = -1;
    matches.forEach((match) => {
      if (match.start < cursor) return;
      accepted.push(match);
      cursor = match.end;
    });
    return accepted;
  }

  function collectEditableNumbers(source) {
    const text = String(source || "");
    const variableRanges = collectTomcVariables(text).map((variable) => ({
      start: variable.start,
      end: variable.end,
    }));
    const numbers = [];
    const pattern = /\d+(?:\.\d+)?/g;
    let match;
    while ((match = pattern.exec(text))) {
      const start = match.index;
      const end = start + match[0].length;
      if (variableRanges.some((range) => start < range.end && end > range.start)) continue;
      numbers.push({
        raw: match[0],
        start,
        end,
        index: numbers.length,
      });
    }
    return numbers;
  }

  function replaceEditableNumber(source, numberIndex, nextValue) {
    const text = String(source || "");
    const index = Number(numberIndex);
    const cleanValue = String(nextValue ?? "").trim();
    if (!Number.isInteger(index) || index < 0 || !/^-?\d+(?:\.\d+)?$/.test(cleanValue)) return text;
    const token = collectEditableNumbers(text)[index];
    if (!token) return text;
    return `${text.slice(0, token.start)}${cleanValue}${text.slice(token.end)}`;
  }

  function wrapEditableNumbers(html, editableNumbers) {
    const tokens = Array.isArray(editableNumbers) ? editableNumbers : [];
    if (!tokens.length) return html;
    let cursor = 0;
    let tokenIndex = 0;
    return String(html || "")
      .split(/(<[^>]+>)/g)
      .map((part) => {
        if (!part || part.startsWith("<")) return part;
        return part.replace(/\d+(?:\.\d+)?/g, (match) => {
          const token = tokens[tokenIndex];
          if (!token || token.raw !== match) return match;
          tokenIndex += 1;
          const sourceIndex = token.index ?? cursor;
          cursor += 1;
          return `<span class="math-number-token" data-latex-number-index="${sourceIndex}" data-latex-number="${escapeAttr(token.raw)}">${match}</span>`;
        });
      })
      .join("");
  }

  function collectLegacyVariableMatches(source, matches) {
    const legacyPattern = /[§?]\{\s*([^}=\n]{1,80}?)(?:\s*=\s*([^}\n]{1,120}))?\s*\}/g;
    let match;
    while ((match = legacyPattern.exec(source))) {
      matches.push({
        raw: match[0],
        label: String(match[1] || "").trim(),
        reference: String(match[2] || "").trim(),
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  function collectShorthandVariableMatches(source, matches) {
    const shorthandPattern = /\?([A-Za-z][A-Za-z0-9_]{0,79})(?:=(#[A-Za-z][A-Za-z0-9_-]*![A-Z]+[0-9]+(?::[A-Z]+[0-9]+)?))?/g;
    let match;
    while ((match = shorthandPattern.exec(source))) {
      const start = match.index;
      const previous = source[start - 1] || "";
      if (/[A-Za-z0-9_\\]/.test(previous)) continue;
      matches.push({
        raw: match[0],
        label: String(match[1] || "").trim(),
        reference: String(match[2] || "").trim(),
        start,
        end: start + match[0].length,
      });
    }
  }

  function recognizeLatexStrokes(strokes) {
    const normalized = normalizeStrokes(strokes);
    if (!normalized.length) return "";
    const metrics = strokeMetrics(normalized);
    if (!metrics) return "";

    const [first, second] = normalized;
    if (normalized.length >= 2 && isQuestionCurve(first) && isDotStroke(second, metrics)) return "?";
    if (normalized.length === 1 && isHorizontalStroke(metrics)) return "-";
    if (normalized.length === 1 && isVerticalStroke(metrics)) return "1";
    if (normalized.length === 1 && isLoopStroke(first, metrics)) return "0";
    if (normalized.length === 2 && isXStroke(normalized, metrics)) return "x";
    if (normalized.length >= 2 && hasFractionBar(normalized)) return "\\frac{a}{b}";
    return "x";
  }

  function normalizeStrokes(strokes) {
    return (Array.isArray(strokes) ? strokes : [])
      .map((stroke) => (Array.isArray(stroke) ? stroke : [])
        .map((point) => ({ x: Number(point?.x), y: Number(point?.y) }))
        .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y)))
      .filter((stroke) => stroke.length);
  }

  function strokeMetrics(strokes) {
    const points = strokes.flat();
    if (!points.length) return null;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
      width: Math.max(1, Math.max(...xs) - Math.min(...xs)),
      height: Math.max(1, Math.max(...ys) - Math.min(...ys)),
      points,
    };
  }

  function isHorizontalStroke(metrics) {
    return metrics.width >= metrics.height * 3 && metrics.height <= Math.max(8, metrics.width * 0.18);
  }

  function isVerticalStroke(metrics) {
    return metrics.height >= metrics.width * 3 && metrics.width <= Math.max(8, metrics.height * 0.18);
  }

  function isQuestionCurve(stroke) {
    if (!stroke || stroke.length < 3) return false;
    const metrics = strokeMetrics([stroke]);
    const start = stroke[0];
    const end = stroke[stroke.length - 1];
    return metrics.height > metrics.width * 1.05 && end.y > start.y && end.x < metrics.maxX;
  }

  function isDotStroke(stroke, allMetrics) {
    const metrics = strokeMetrics([stroke]);
    if (!metrics) return false;
    return metrics.width <= Math.max(8, allMetrics.width * 0.18)
      && metrics.height <= Math.max(8, allMetrics.height * 0.12)
      && metrics.minY > allMetrics.minY + allMetrics.height * 0.55;
  }

  function isLoopStroke(stroke, metrics) {
    if (!stroke || stroke.length < 4) return false;
    const start = stroke[0];
    const end = stroke[stroke.length - 1];
    const closedDistance = Math.hypot(start.x - end.x, start.y - end.y);
    return closedDistance <= Math.max(metrics.width, metrics.height) * 0.35 && metrics.width > 8 && metrics.height > 8;
  }

  function isXStroke(strokes, metrics) {
    return strokes.every((stroke) => {
      const local = strokeMetrics([stroke]);
      return local && local.width > metrics.width * 0.35 && local.height > metrics.height * 0.35;
    });
  }

  function hasFractionBar(strokes) {
    return strokes.some((stroke) => {
      const metrics = strokeMetrics([stroke]);
      return metrics && isHorizontalStroke(metrics);
    });
  }

  function mathVariableHtml(label, reference) {
    const cleanLabel = String(label || "").trim();
    const cleanReference = String(reference || "").trim();
    const refAttr = cleanReference ? ` data-formula-reference="${escapeAttr(cleanReference)}"` : "";
    const classes = `math-variable${cleanReference ? " linked" : ""}`;
    return `<span class="${classes}" data-latex-variable="${escapeAttr(cleanLabel)}"${refAttr}>${escapeHtml(cleanLabel || cleanReference || "var")}</span>`;
  }

  function htmlElementToMarkdown(element, displayMode = false) {
    const latex = String(element?.dataset?.latex || element?.textContent || "").trim();
    if (!latex) return "";
    return displayMode ? `$$\n${latex}\n$$` : `\\(${latex}\\)`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, "&#39;");
  }

  function unescapeHtml(value) {
    return String(value ?? "")
      .replace(/&quot;/g, "\"")
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  return {
    renderInlineEscapedText,
    renderBlock,
    renderLatex,
    htmlElementToMarkdown,
    fallbackLatexHtml,
    extractVariables,
    extractVariablesFromMarkdown,
    collectEditableNumbers,
    replaceEditableNumber,
    recognizeLatexStrokes,
  };
});
