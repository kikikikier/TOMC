(function bootMathInkLab() {
  "use strict";

  const engine = window.MathInkEngine;
  const canvas = document.getElementById("inkCanvas");
  const context = canvas.getContext("2d");
  const latexOutput = document.getElementById("latexOutput");
  const mathPreview = document.getElementById("mathPreview");
  const floatingResult = document.getElementById("floatingResult");
  const recognitionCard = document.getElementById("recognitionCard");
  const recognitionState = document.getElementById("recognitionState");
  const recognitionDetail = document.getElementById("recognitionDetail");
  const rawGlyphs = document.getElementById("rawGlyphs");
  const confidenceStat = document.getElementById("confidenceStat");
  const latencyStat = document.getElementById("latencyStat");
  const pointsStat = document.getElementById("pointsStat");
  const payloadStat = document.getElementById("payloadStat");
  const glyphStrip = document.getElementById("glyphStrip");
  const debugToggle = document.getElementById("debugToggle");
  const undoButton = document.getElementById("undoButton");
  const clearButton = document.getElementById("clearButton");
  const copyButton = document.getElementById("copyButton");

  let strokes = [];
  let activeStroke = null;
  let latestResult = engine.recognizeInkFormula([]);
  let recognitionTimer = 0;
  let framePending = false;
  let externalTemplateSummary = "Built-in template bank";
  debugToggle.checked = true;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#039;",
    }[char]));
  }

  function renderInlineLatex(latex) {
    if (!latex) return "";
    const fractionMatch = latex.match(/^\\frac\{([^{}]*)\}\{([^{}]*)\}$/);
    if (fractionMatch) {
      return `<span class="fraction"><span class="num">${renderInlineLatex(fractionMatch[1])}</span><span class="den">${renderInlineLatex(fractionMatch[2])}</span></span>`;
    }
    const sqrtMatch = latex.match(/^\\sqrt\{([^{}]*)\}$/);
    if (sqrtMatch) {
      return `<span class="sqrt"><span>${renderInlineLatex(sqrtMatch[1])}</span></span>`;
    }
    const logMatch = latex.match(/^\\log\((.*)\)$/);
    if (logMatch) {
      return `<span class="func">log</span>(${renderInlineLatex(logMatch[1])})`;
    }
    return escapeHtml(latex)
      .replace(/\\sum/g, "<span class=\"sum-symbol\">&sum;</span>")
      .replace(/\?([a-zA-Z][a-zA-Z0-9_]*)/g, "<span class=\"unknown-var\">?$1</span>")
      .replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>");
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  function statusLabel(status) {
    return {
      empty: "Waiting for ink",
      collecting: "Collecting stroke",
      partial: "Formula incomplete",
      recognized: "LaTeX formula assembled",
      ambiguous: "Check ambiguous glyphs",
      "low-confidence": "Low confidence",
    }[status] || "Recognition status";
  }

  function setRecognitionUi(status, detail, raw = "") {
    recognitionCard.dataset.status = status;
    recognitionState.textContent = statusLabel(status);
    recognitionDetail.textContent = detail;
    rawGlyphs.textContent = raw || "-";
  }

  function glyphTooltip(glyph) {
    const label = glyph.displayLabel ?? glyph.label;
    const raw = glyph.displayLabel && glyph.displayLabel !== glyph.label ? `; raw: ${glyph.label}` : "";
    const confidence = `${Math.round(glyph.confidence * 100)}%`;
    const alternatives = (glyph.alternatives || [])
      .slice(0, 4)
      .map((item) => `${item.label} ${Math.round(item.confidence * 100)}%`)
      .join(", ");
    return alternatives ? `${label}${raw}; ${confidence}; alternatives: ${alternatives}` : `${label}${raw}; ${confidence}`;
  }

  function feedbackDetail(feedback, result) {
    if (feedback.status === "empty") return "Draw a formula or load a sample.";
    const stats = result.stats || {};
    const parts = [
      `${stats.strokeCount || 0} strokes`,
      `${stats.pointCount || 0} points`,
      `${feedback.glyphCount || 0} glyphs`,
    ];
    if (feedback.lowConfidenceLabels?.length) {
      parts.push(`low: ${feedback.lowConfidenceLabels.join(", ")}`);
    }
    if (feedback.ambiguousLabels?.length) {
      parts.push(`ambiguous: ${feedback.ambiguousLabels.join(", ")}`);
    }
    return `${feedback.message}. ${parts.join(" · ")}. ${externalTemplateSummary}.`;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      t: Math.round(performance.now()),
    };
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    requestDraw();
  }

  function drawStroke(stroke, options = {}) {
    if (!stroke.length) return;
    if (stroke.length === 1) {
      context.beginPath();
      context.fillStyle = options.color || "#24313d";
      context.arc(stroke[0].x, stroke[0].y, (options.width || 3) * 0.85, 0, Math.PI * 2);
      context.fill();
      return;
    }
    context.beginPath();
    context.lineJoin = "round";
    context.lineCap = "round";
    context.lineWidth = options.width || 3;
    context.strokeStyle = options.color || "#24313d";
    context.moveTo(stroke[0].x, stroke[0].y);
    for (let index = 1; index < stroke.length; index += 1) {
      const previous = stroke[index - 1];
      const point = stroke[index];
      const midX = (previous.x + point.x) / 2;
      const midY = (previous.y + point.y) / 2;
      context.quadraticCurveTo(previous.x, previous.y, midX, midY);
    }
    context.lineTo(stroke[stroke.length - 1].x, stroke[stroke.length - 1].y);
    context.stroke();
  }

  function drawGlyphBoxes() {
    if (!debugToggle.checked || !latestResult.glyphs.length) return;
    context.save();
    context.lineWidth = 1;
    context.strokeStyle = "rgba(217, 77, 124, 0.8)";
    context.fillStyle = "rgba(217, 77, 124, 0.92)";
    context.font = "700 12px Inter, sans-serif";
    latestResult.glyphs.forEach((glyph) => {
      const box = glyph.bounds;
      context.strokeRect(box.minX - 4, box.minY - 4, box.width + 8, box.height + 8);
      context.fillText(glyph.displayLabel ?? glyph.label, box.minX - 4, box.minY - 8);
    });
    context.restore();
  }

  function draw() {
    framePending = false;
    const rect = canvas.getBoundingClientRect();
    context.clearRect(0, 0, rect.width, rect.height);
    strokes.forEach((stroke) => drawStroke(stroke));
    if (activeStroke) {
      drawStroke(activeStroke, { color: "#d94d7c", width: 3.2 });
    }
    drawGlyphBoxes();
  }

  function requestDraw() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(draw);
  }

  function updateResult(result) {
    latestResult = result;
    const latex = result.latex || "";
    const feedback = result.feedback || {
      status: latex ? "recognized" : "empty",
      message: latex ? "LaTeX formula assembled" : "Waiting for ink",
      rawLabels: result.glyphs.map((glyph) => glyph.label).join(""),
    };
    latexOutput.textContent = latex || "No ink yet";
    mathPreview.innerHTML = renderInlineLatex(latex) || "<span class=\"empty-preview\">...</span>";
    floatingResult.innerHTML = renderInlineLatex(latex) || escapeHtml(feedback.message);
    setRecognitionUi(feedback.status, feedbackDetail(feedback, result), feedback.rawLabels);
    confidenceStat.textContent = `${Math.round((result.confidence || 0) * 100)}%`;
    latencyStat.textContent = `${Math.round(result.stats.elapsedMs || 0)} ms`;
    pointsStat.textContent = String(result.stats.pointCount || 0);
    payloadStat.textContent = formatBytes(result.stats.estimatedBytes || 0);
    glyphStrip.innerHTML = "";
    result.glyphs.forEach((glyph) => {
      const item = document.createElement("span");
      item.className = "glyph-pill";
      if (glyph.confidence < 0.58) item.classList.add("low");
      if (glyph.ambiguous) item.classList.add("ambiguous");
      item.textContent = glyph.displayLabel ?? glyph.label;
      item.title = glyphTooltip(glyph);
      glyphStrip.appendChild(item);
    });
    requestDraw();
  }

  function recognizeSoon(delay = 90) {
    window.clearTimeout(recognitionTimer);
    recognitionTimer = window.setTimeout(() => {
      updateResult(engine.recognizeInkFormula(activeStroke ? [...strokes, activeStroke] : strokes));
    }, delay);
  }

  function startStroke(event) {
    if (event.button !== undefined && event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    activeStroke = [canvasPoint(event)];
    setRecognitionUi("collecting", "Capturing stroke points. Recognition updates after the stroke.", latestResult.feedback?.rawLabels || "");
    requestDraw();
  }

  function extendStroke(event) {
    if (!activeStroke) return;
    const point = canvasPoint(event);
    const previous = activeStroke[activeStroke.length - 1];
    if (Math.hypot(point.x - previous.x, point.y - previous.y) < 1.6) return;
    activeStroke.push(point);
    requestDraw();
    setRecognitionUi("collecting", `${activeStroke.length} points in current stroke.`, latestResult.feedback?.rawLabels || "");
    recognizeSoon(120);
  }

  function finishStroke(event) {
    if (!activeStroke) return;
    if (event) extendStroke(event);
    if (activeStroke.length > 0) {
      strokes.push(activeStroke);
    }
    activeStroke = null;
    updateResult(engine.recognizeInkFormula(strokes));
  }

  function undoStroke() {
    if (activeStroke) {
      activeStroke = null;
    } else {
      strokes.pop();
    }
    updateResult(engine.recognizeInkFormula(strokes));
  }

  function setSample(name) {
    strokes = engine.demoStrokes(name);
    activeStroke = null;
    updateResult(engine.recognizeInkFormula(strokes));
  }

  canvas.addEventListener("pointerdown", startStroke);
  canvas.addEventListener("pointermove", extendStroke);
  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);
  window.addEventListener("resize", resizeCanvas);

  document.querySelectorAll("[data-sample]").forEach((button) => {
    button.addEventListener("click", () => setSample(button.dataset.sample));
  });

  undoButton.addEventListener("click", undoStroke);

  window.addEventListener("keydown", (event) => {
    const isUndo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z";
    if (!isUndo) return;
    event.preventDefault();
    undoStroke();
  });

  clearButton.addEventListener("click", () => {
    strokes = [];
    activeStroke = null;
    updateResult(engine.recognizeInkFormula(strokes));
  });

  copyButton.addEventListener("click", async () => {
    const value = latestResult.latex || "";
    if (!value) return;
    await navigator.clipboard.writeText(value);
    copyButton.textContent = "Copied";
    window.setTimeout(() => {
      copyButton.textContent = "Copy LaTeX";
    }, 900);
  });

  debugToggle.addEventListener("change", requestDraw);

  async function loadExternalTemplates() {
    try {
      const response = await fetch("./mathwriting-templates.generated.json", { cache: "no-store" });
      if (!response.ok) return;
      const bank = await response.json();
      const count = engine.setExternalTemplates?.(bank.templates || []) || 0;
      if (!count) return;
      externalTemplateSummary = `MathWriting excerpt templates: ${count}`;
      updateResult(engine.recognizeInkFormula(strokes));
    } catch (error) {
      console.warn("MathWriting template bank unavailable", error);
    }
  }

  resizeCanvas();
  updateResult(latestResult);
  loadExternalTemplates();
})();
