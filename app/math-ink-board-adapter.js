(function attachMathInkBoardAdapter(root) {
  const DEFAULT_MATH_NODE_SIZE = Object.freeze({ width: 360, height: 128 });

  function strokeCount(strokes) {
    return Array.isArray(strokes) ? strokes.length : 0;
  }

  function pointCount(strokes) {
    return Array.isArray(strokes)
      ? strokes.reduce((total, stroke) => total + (Array.isArray(stroke) ? stroke.length : 0), 0)
      : 0;
  }

  function confidencePct(confidence) {
    const value = Number(confidence);
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100, Math.round(value * 100)));
  }

  function safeMathSummary(result = {}, strokes = [], elapsedMs = 0) {
    const stats = result.stats || {};
    return {
      status: result.latex ? "ok" : "empty",
      metrics: {
        strokeCount: strokeCount(strokes),
        pointCount: Number(stats.pointCount || stats.points || pointCount(strokes)) || pointCount(strokes),
        glyphCount: Number(stats.glyphCount || result.glyphs?.length || 0) || 0,
        confidencePct: confidencePct(result.confidence),
        elapsedMs: Math.max(0, Math.round(Number(stats.elapsedMs || elapsedMs) || 0)),
        estimatedBytes: Number(stats.estimatedBytes || stats.payloadBytes || 0) || 0,
      },
    };
  }

  class MathInkBoardAdapter {
    constructor(options = {}) {
      this.engine = options.engine || root.MathInkEngine || null;
      this.contentMath = options.contentMath || root.TOMCContentMath || null;
      this.logger = options.logger || null;
      this.fetchImpl = options.fetchImpl || root.fetch?.bind(root);
      this.templateUrl = options.templateUrl || "./ink-latex-lab/mathwriting-templates.generated.json";
      this.detexifyUrl = options.detexifyUrl || "";
      this.clock = typeof options.clock === "function" ? options.clock : () => Date.now();
      this.handwritingVariableState = options.handwritingVariableState || null;
      this.templatesLoaded = false;
      this.templateCount = 0;
      this.detexifySymbolCount = 0;
    }

    async loadTemplates() {
      if (this.templatesLoaded || !this.fetchImpl) {
        return {
          loaded: this.templatesLoaded,
          templateCount: this.templateCount,
          detexifySymbolCount: this.detexifySymbolCount,
        };
      }
      try {
        if (this.engine?.setExternalTemplates && this.templateUrl) {
          const response = await this.fetchImpl(this.templateUrl);
          if (!response?.ok) throw new Error(`template load failed ${response?.status || ""}`.trim());
          const payload = await response.json();
          const templates = Array.isArray(payload?.templates) ? payload.templates : Array.isArray(payload) ? payload : [];
          this.engine.setExternalTemplates(templates);
          this.templateCount = templates.length;
        }
        if (this.engine?.setDetexifySymbols && this.detexifyUrl) {
          const response = await this.fetchImpl(this.detexifyUrl);
          if (!response?.ok) throw new Error(`detexify load failed ${response?.status || ""}`.trim());
          const payload = await response.json();
          const symbols = Array.isArray(payload?.symbols) ? payload.symbols : Array.isArray(payload) ? payload : [];
          this.detexifySymbolCount = this.engine.setDetexifySymbols(symbols);
        }
        this.templatesLoaded = true;
        this.logger?.log("latex-ocr", "templates-loaded", {
          status: "ok",
          metrics: {
            templateCount: this.templateCount,
            detexifySymbolCount: this.detexifySymbolCount,
          },
        });
        return {
          loaded: true,
          templateCount: this.templateCount,
          detexifySymbolCount: this.detexifySymbolCount,
        };
      } catch {
        this.logger?.log("latex-ocr", "templates-loaded", { status: "error" });
        return {
          loaded: false,
          templateCount: this.templateCount,
          detexifySymbolCount: this.detexifySymbolCount,
        };
      }
    }

    recognize(strokes = [], options = {}) {
      const startedAt = this.clock();
      let result = null;
      if (this.engine?.recognizeInkFormula) {
        result = this.engine.recognizeInkFormula(strokes, options.recognizerOptions || {});
      } else {
        const latex = this.contentMath?.recognizeLatexStrokes?.(strokes) || "";
        result = {
          latex,
          confidence: latex ? 0.35 : 0,
          glyphs: [],
          stats: { pointCount: pointCount(strokes), elapsedMs: this.clock() - startedAt },
        };
      }
      const summary = safeMathSummary(result, strokes, this.clock() - startedAt);
      this.logger?.log("latex-ocr", "recognize", {
        status: summary.status,
        targetKind: options.targetKind || "canvas",
        surface: options.surface || "board",
        metrics: summary.metrics,
      });
      return { latex: result.latex || "", result, summary };
    }

    async recognizeWithHandwritingVariables(strokes = [], options = {}) {
      const recognition = this.recognize(strokes, options);
      if (!this.handwritingVariableState?.refineRecognition) return recognition;
      return this.handwritingVariableState.refineRecognition(strokes, recognition, options);
    }

    defaultNodeSize() {
      return { ...DEFAULT_MATH_NODE_SIZE };
    }
  }

  function createMathInkBoardAdapter(options = {}) {
    return new MathInkBoardAdapter(options);
  }

  const api = {
    DEFAULT_MATH_NODE_SIZE,
    MathInkBoardAdapter,
    createMathInkBoardAdapter,
    safeMathSummary,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TomcMathInkBoardAdapter = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
