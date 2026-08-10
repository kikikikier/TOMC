(function initTomcHandwritingVariableRecognitionState(root, factory) {
  const moduleValue = factory(root);
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCHandwritingVariableRecognitionState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTomcHandwritingVariableRecognitionState(root) {
  const DEFAULT_HANDWRITING_OPTIONS = Object.freeze({
    languages: ["en"],
    recognitionType: "text",
  });

  const FORBIDDEN_TEXT_COMMANDS = [
    "shortdownarrow",
    "textestimated",
    "textcomp",
    "latex",
  ];

  function normalizeVariableCandidate(value) {
    const normalized = String(value || "").normalize("NFKC").trim();
    if (!normalized) return "";
    if (/[\\]/.test(normalized)) return "";
    const lower = normalized.toLowerCase();
    if (FORBIDDEN_TEXT_COMMANDS.some((word) => lower.includes(word))) return "";
    const afterMarker = normalized.includes("?")
      ? normalized.slice(normalized.indexOf("?") + 1)
      : normalized;
    let text = "";
    for (const char of afterMarker) {
      if (/^[A-Za-z]$/.test(char)) {
        text += char;
        continue;
      }
      if (/\s/.test(char)) continue;
      break;
    }
    return text;
  }

  function predictionTextItems(prediction) {
    if (!prediction) return [];
    if (typeof prediction === "string") return [prediction];
    const items = [];
    if (typeof prediction.text === "string") items.push(prediction.text);
    if (typeof prediction.value === "string") items.push(prediction.value);
    if (Array.isArray(prediction.alternatives)) {
      prediction.alternatives.forEach((alternative) => {
        items.push(...predictionTextItems(alternative));
      });
    }
    return items;
  }

  function unique(values) {
    const seen = new Set();
    return values.filter((value) => {
      if (!value || seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }

  function variableCandidatesFromPrediction(prediction) {
    return unique(predictionTextItems(prediction).map(normalizeVariableCandidate));
  }

  function variableCandidatesFromPredictions(predictions) {
    return unique((Array.isArray(predictions) ? predictions : [predictions])
      .flatMap(variableCandidatesFromPrediction));
  }

  function replaceFirstTomcVariable(latex, variable) {
    const source = String(latex || "");
    const label = normalizeVariableCandidate(variable);
    if (!source.includes("?") || !label) return source;
    return source.replace(/\?[A-Za-z]*/, `?${label}`);
  }

  function normalizeStroke(stroke, strokeIndex = 0) {
    const points = Array.isArray(stroke) ? stroke : [];
    return points
      .map((point, pointIndex) => ({
        x: Number(point?.x),
        y: Number(point?.y),
        t: Number.isFinite(Number(point?.t)) ? Number(point.t) : strokeIndex * 1000 + pointIndex * 8,
      }))
      .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  }

  function timeoutValue(resolve) {
    resolve({ variable: "", candidates: [], status: "timeout", supported: true });
  }

  function withTimeout(promise, timeoutMs) {
    return Promise.race([
      promise,
      new Promise((resolve) => root.setTimeout
        ? root.setTimeout(() => timeoutValue(resolve), timeoutMs)
        : setTimeout(() => timeoutValue(resolve), timeoutMs)),
    ]);
  }

  function createStrokePayload(points, options = {}) {
    const StrokeCtor = options.HandwritingStroke || root.HandwritingStroke;
    if (typeof StrokeCtor === "function") {
      try {
        return new StrokeCtor(points);
      } catch {
        return points;
      }
    }
    return points;
  }

  function createHandwritingVariableRecognitionState(options = {}) {
    const nav = options.navigator || root.navigator || {};
    const handwritingOptions = {
      ...DEFAULT_HANDWRITING_OPTIONS,
      ...(options.handwritingOptions || {}),
    };
    const timeoutMs = Math.max(80, Number(options.timeoutMs || 420) || 420);
    let recognizerPromise = null;

    const isAvailable = () => typeof nav.createHandwritingRecognizer === "function";

    const recognizer = () => {
      if (!isAvailable()) return Promise.resolve(null);
      if (!recognizerPromise) {
        recognizerPromise = Promise.resolve(nav.createHandwritingRecognizer(handwritingOptions))
          .catch(() => null);
      }
      return recognizerPromise;
    };

    const recognizeVariableOnce = async (strokes = []) => {
      const activeRecognizer = await recognizer();
      if (!activeRecognizer) {
        return { variable: "", candidates: [], status: "unsupported", supported: false };
      }
      const drawing = typeof activeRecognizer.startDrawing === "function"
        ? activeRecognizer.startDrawing({})
        : activeRecognizer;
      const cleanStrokes = (Array.isArray(strokes) ? strokes : [])
        .map(normalizeStroke)
        .filter((stroke) => stroke.length);

      cleanStrokes.forEach((stroke) => {
        drawing.addStroke?.(createStrokePayload(stroke, options));
      });

      const predictions = typeof drawing.getPrediction === "function"
        ? await drawing.getPrediction()
        : typeof activeRecognizer.recognize === "function"
          ? await activeRecognizer.recognize(cleanStrokes)
          : [];
      const candidates = variableCandidatesFromPredictions(predictions);
      drawing.finish?.();
      return {
        variable: candidates[0] || "",
        candidates,
        status: candidates.length ? "recognized" : "empty",
        supported: true,
      };
    };

    const recognizeVariable = (strokes = []) => {
      if (!isAvailable()) {
        return Promise.resolve({ variable: "", candidates: [], status: "unsupported", supported: false });
      }
      return withTimeout(recognizeVariableOnce(strokes), timeoutMs)
        .catch(() => ({ variable: "", candidates: [], status: "error", supported: true }));
    };

    const refineRecognition = async (strokes = [], recognition = {}) => {
      const latex = String(recognition?.latex || recognition?.result?.latex || "");
      if (!latex.includes("?")) return recognition;
      const variableResult = await recognizeVariable(strokes);
      const nextLatex = replaceFirstTomcVariable(latex, variableResult.variable);
      if (!variableResult.variable || nextLatex === latex) {
        return {
          ...recognition,
          handwritingVariable: variableResult,
        };
      }
      return {
        ...recognition,
        latex: nextLatex,
        result: recognition.result
          ? { ...recognition.result, latex: nextLatex }
          : { latex: nextLatex },
        handwritingVariable: variableResult,
      };
    };

    return {
      isAvailable,
      recognizeVariable,
      refineRecognition,
      handwritingOptions: () => ({ ...handwritingOptions, languages: [...handwritingOptions.languages] }),
    };
  }

  return {
    DEFAULT_HANDWRITING_OPTIONS,
    createHandwritingVariableRecognitionState,
    normalizeVariableCandidate,
    variableCandidatesFromPrediction,
    variableCandidatesFromPredictions,
    replaceFirstTomcVariable,
  };
});
