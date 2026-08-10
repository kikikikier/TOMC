(function initNoteMeasurementModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCNoteMeasurement = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createNoteMeasurementModule() {
  const defaultBaseSize = 240;
  const defaultFit = {
    min: 13,
    max: 34,
    step: 0.5,
    defaultHeight: defaultBaseSize,
    paddingX: 36,
    paddingY: 32,
    overflowTolerance: 2,
    growPadding: 8,
    shrinkPadding: 6,
    maxHeight: 1200,
  };
  const defaultCurve = [
    [0, 34],
    [1, 34],
    [2, 33.5],
    [3, 33],
    [5, 32.5],
    [8, 32],
    [12, 31],
    [18, 30],
    [26, 29],
    [36, 28],
    [48, 27],
    [64, 26],
    [84, 25],
    [108, 24],
    [136, 23],
    [170, 22],
    [210, 21],
    [255, 20],
    [306, 19],
    [364, 18],
    [430, 17],
    [505, 16],
    [590, 15],
    [690, 14],
    [820, 13],
  ];

  function createNoteMeasurement(options = {}) {
    const baseSize = finitePositive(options.baseSize, defaultBaseSize);
    const fit = {
      ...defaultFit,
      defaultHeight: baseSize,
      ...(options.fit || {}),
    };
    const curve = Array.isArray(options.curve) && options.curve.length ? options.curve : defaultCurve;
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord;
    const roundFloat = typeof options.roundFloat === "function" ? options.roundFloat : defaultRoundFloat;
    const clampValue = typeof options.clampValue === "function" ? options.clampValue : defaultClampValue;

    function plainTextForFit(contentOrElement) {
      const text = typeof contentOrElement === "string"
        ? contentOrElement
        : contentOrElement?.innerText || contentOrElement?.textContent || "";
      return String(text || "").replace(/\s+\n/g, "\n").trim();
    }

    function fitScore(contentOrElement) {
      const plain = plainTextForFit(contentOrElement);
      if (!plain) return 0;
      const compactChars = plain.replace(/\s/g, "").length;
      const words = plain.trim() ? plain.trim().split(/\s+/).length : 0;
      const explicitLines = plain.split(/\n/).length;
      return compactChars + Math.max(0, words - 1) * 0.75 + Math.max(0, explicitLines - 1) * 8;
    }

    function curveFontSize(score) {
      if (score <= curve[0][0]) return curve[0][1];
      for (let index = 1; index < curve.length; index += 1) {
        const [nextScore, nextSize] = curve[index];
        if (score > nextScore) continue;
        const [previousScore, previousSize] = curve[index - 1];
        const span = Math.max(1, nextScore - previousScore);
        const progress = clampValue((score - previousScore) / span, 0, 1);
        return previousSize + (nextSize - previousSize) * progress;
      }
      return curve[curve.length - 1][1];
    }

    function roundFontSize(value) {
      const step = Number(fit.step) || 1;
      return roundFloat(Math.round(Number(value) / step) * step, 1);
    }

    function contentLineHeightRatio(fontSize) {
      const size = Number(fontSize) || 16;
      const min = Number(fit.min) || 13;
      const max = Number(fit.max) || 34;
      const progress = Math.max(0, Math.min(1, (size - min) / Math.max(1, max - min)));
      return Math.round((1.34 - progress * 0.26) * 1000) / 1000;
    }

    function preferredFontSize(node, contentOrElement) {
      const score = fitScore(contentOrElement);
      const curveSize = curveFontSize(score);
      const width = Math.max(48, Number(node?.width || baseSize) - fit.paddingX);
      const height = Math.max(36, Number(node?.height || baseSize) - fit.paddingY);
      const baseArea = Math.max(1, (baseSize - fit.paddingX) * (baseSize - fit.paddingY));
      const areaScale = clampValue(Math.sqrt((width * height) / baseArea), 0.88, 1.12);
      const adjusted = curveSize + (areaScale - 1) * 5;
      return roundFontSize(clampValue(adjusted, fit.min, fit.max));
    }

    function heuristicFontSize(node, contentOrElement) {
      const plain = plainTextForFit(contentOrElement) || " ";
      const lines = plain.split(/\n/);
      const availableWidth = Math.max(48, Number(node?.width || baseSize) - fit.paddingX);
      const availableHeight = Math.max(36, Number(node?.height || baseSize) - fit.paddingY);
      const step = Number(fit.step) || 1;
      const startSize = preferredFontSize(node, contentOrElement);
      for (let size = startSize; size >= fit.min; size = roundFloat(size - step, 1)) {
        const charWidth = size * 0.54;
        const lineHeight = size * contentLineHeightRatio(size);
        const visualLines = lines.reduce((sum, line) => {
          const length = Math.max(1, String(line || "").length);
          return sum + Math.max(1, Math.ceil((length * charWidth) / availableWidth));
        }, 0);
        if (visualLines * lineHeight <= availableHeight) return size;
      }
      return fit.min;
    }

    function canMeasureContent(contentElement) {
      return Boolean(
        contentElement?.isConnected &&
        contentElement.clientWidth > 0 &&
        contentElement.clientHeight > 0,
      );
    }

    function measureFitAtSize(nodeElement, contentElement, fontSize) {
      nodeElement.style.setProperty("--note-content-size", `${fontSize}px`);
      nodeElement.style.setProperty("--note-content-line-height", contentLineHeightRatio(fontSize));
      const overflowX = Math.max(0, contentElement.scrollWidth - contentElement.clientWidth);
      const overflowY = Math.max(0, contentElement.scrollHeight - contentElement.clientHeight);
      return {
        overflowX,
        overflowY,
        fits: overflowX <= fit.overflowTolerance && overflowY <= fit.overflowTolerance,
      };
    }

    function autoFitBaseHeight(node) {
      const runtimeBase = Number(node?._noteAutoFitBaseHeight);
      if (Number.isFinite(runtimeBase) && runtimeBase > 0) return runtimeBase;
      return fit.defaultHeight;
    }

    function fitsAtHeight(node, nodeElement, contentElement, height) {
      const previousHeight = node.height;
      const previousStyleHeight = nodeElement.style.height;
      const previousFontSize = nodeElement.style.getPropertyValue("--note-content-size");
      node.height = height;
      nodeElement.style.height = `${height}px`;
      const fontSize = adaptiveFontSize(node, nodeElement, contentElement);
      const measured = measureFitAtSize(nodeElement, contentElement, fontSize);
      node.height = previousHeight;
      nodeElement.style.height = previousStyleHeight;
      if (previousFontSize) nodeElement.style.setProperty("--note-content-size", previousFontSize);
      else nodeElement.style.removeProperty("--note-content-size");
      return { fontSize, measured, fits: measured.fits };
    }

    function shrinkHeightForContent(node, nodeElement, contentElement) {
      const currentHeight = Number(node?.height || fit.defaultHeight);
      const baseHeight = Math.min(currentHeight, autoFitBaseHeight(node));
      if (currentHeight <= baseHeight + fit.shrinkPadding) return currentHeight;
      if (fitsAtHeight(node, nodeElement, contentElement, baseHeight).fits) return baseHeight;
      let low = baseHeight;
      let high = currentHeight;
      let best = currentHeight;
      for (let index = 0; index < 9 && low <= high; index += 1) {
        const mid = roundCoord((low + high) / 2);
        if (fitsAtHeight(node, nodeElement, contentElement, mid).fits) {
          best = mid;
          high = mid - 1;
        } else {
          low = mid + 1;
        }
      }
      return best;
    }

    function adaptiveFontSize(node, nodeElement, contentElement) {
      if (!canMeasureContent(contentElement)) return heuristicFontSize(node, contentElement);
      const step = Number(fit.step) || 1;
      const startSize = preferredFontSize(node, contentElement);
      for (let size = startSize; size >= fit.min; size = roundFloat(size - step, 1)) {
        if (measureFitAtSize(nodeElement, contentElement, size).fits) return size;
      }
      return fit.min;
    }

    function applyTextFit(node, nodeElement, contentElement, options = {}) {
      if (!node || node.type !== "note" || !nodeElement || !contentElement) return null;
      let fontSize = adaptiveFontSize(node, nodeElement, contentElement);
      const plain = plainTextForFit(contentElement);
      const lineCount = plain ? plain.split(/\n/).length : 1;
      let compact = fontSize > fit.min + 0.01 && plain.length <= 140 && lineCount <= 4;
      const applyVisualFit = () => {
        compact = fontSize > fit.min + 0.01 && plain.length <= 140 && lineCount <= 4;
        nodeElement.style.setProperty("--note-content-size", `${fontSize}px`);
        nodeElement.style.setProperty("--note-content-line-height", contentLineHeightRatio(fontSize));
        nodeElement.style.setProperty("--note-content-align", compact ? "center" : "left");
        nodeElement.style.setProperty("--note-content-justify", compact ? "center" : "flex-start");
        nodeElement.style.setProperty("--note-content-items", "stretch");
      };
      applyVisualFit();
      let measured = canMeasureContent(contentElement)
        ? measureFitAtSize(nodeElement, contentElement, fontSize)
        : { overflowY: 0 };
      if (options.grow && canMeasureContent(contentElement)) {
        const nextHeight = shrinkHeightForContent(node, nodeElement, contentElement);
        if (nextHeight < Number(node.height || 0) - fit.shrinkPadding) {
          node.height = nextHeight;
          nodeElement.style.height = `${nextHeight}px`;
          fontSize = adaptiveFontSize(node, nodeElement, contentElement);
          applyVisualFit();
          measured = measureFitAtSize(nodeElement, contentElement, fontSize);
          return { fontSize, height: nextHeight, grown: false, shrunk: true, resized: true };
        }
      }
      if (options.grow && fontSize <= fit.min + 0.01 && measured.overflowY > fit.overflowTolerance) {
        node._noteAutoFitBaseHeight = node._noteAutoFitBaseHeight || Number(node.height || fit.defaultHeight);
        const nextHeight = Math.min(
          fit.maxHeight,
          Math.ceil(Number(node.height || baseSize) + measured.overflowY + fit.growPadding),
        );
        if (nextHeight > Number(node.height || 0)) {
          node.height = nextHeight;
          nodeElement.style.height = `${nextHeight}px`;
          return { fontSize, height: nextHeight, grown: true, shrunk: false, resized: true };
        }
      }
      return { fontSize, height: Number(node.height || 0), grown: false, shrunk: false, resized: false };
    }

    return {
      plainTextForFit,
      fitScore,
      contentLineHeightRatio,
      preferredFontSize,
      heuristicFontSize,
      canMeasureContent,
      measureFitAtSize,
      adaptiveFontSize,
      applyTextFit,
    };
  }

  function finitePositive(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : fallback;
  }

  function defaultRoundCoord(value) {
    return Math.round((Number(value) || 0) * 1000) / 1000;
  }

  function defaultRoundFloat(value, places = 1) {
    const factor = 10 ** places;
    return Math.round((Number(value) || 0) * factor) / factor;
  }

  function defaultClampValue(value, min, max) {
    return Math.min(max, Math.max(min, Number(value)));
  }

  return {
    createNoteMeasurement,
  };
});
