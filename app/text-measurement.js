(function initTextMeasurementModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTextMeasurement = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTextMeasurementModule() {
  function createTextMeasurement(options = {}) {
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord;
    const markdownFromElement = typeof options.markdownFromElement === "function"
      ? options.markdownFromElement
      : defaultMarkdownFromElement;
    const minWidth = Number.isFinite(Number(options.minWidth)) ? Number(options.minWidth) : 8;
    const minHeight = Number.isFinite(Number(options.minHeight)) ? Number(options.minHeight) : 8;
    const changeTolerance = Number.isFinite(Number(options.changeTolerance)) ? Number(options.changeTolerance) : 0.5;

    function estimateTextSize(content, props = {}) {
      const fontSize = Math.max(10, Number(props.fontSize || props.textSize || 28));
      const lines = String(content || "Text").split("\n");
      const charWidth = fontSize * 0.58;
      const longest = Math.max(4, ...lines.map((line) => line.length || 1));
      return {
        width: Math.ceil(longest * charWidth + 14),
        height: Math.ceil(Math.max(1, lines.length) * fontSize * 1.16 + 10),
      };
    }

    function measureContentBounds(contentElement, fallbackContent = "", props = {}) {
      const fallback = estimateTextSize(fallbackContent, props);
      if (!contentElement) return fallback;
      const width = Math.ceil(Number(contentElement.offsetWidth) || Number(contentElement.scrollWidth) || fallback.width);
      const height = Math.ceil(Number(contentElement.offsetHeight) || Number(contentElement.scrollHeight) || fallback.height);
      return {
        width: Math.max(minWidth, width),
        height: Math.max(minHeight, height),
      };
    }

    function applyMeasuredBounds(node, nodeElement, contentElement) {
      if (!node || node.type !== "text" || !nodeElement || !contentElement) return null;
      const content = markdownFromElement(contentElement);
      const size = measureContentBounds(contentElement, content, node);
      const width = roundCoord(size.width);
      const height = roundCoord(size.height);
      const changed =
        Math.abs((Number(node.width) || 0) - width) > changeTolerance ||
        Math.abs((Number(node.height) || 0) - height) > changeTolerance;
      node.width = width;
      node.height = height;
      nodeElement.style.width = `${width}px`;
      nodeElement.style.height = `${height}px`;
      return { width, height, changed };
    }

    return {
      estimateTextSize,
      measureContentBounds,
      applyMeasuredBounds,
    };
  }

  function defaultMarkdownFromElement(element) {
    return String(element?.textContent || "");
  }

  function defaultRoundCoord(value) {
    return Math.round((Number(value) || 0) * 1000) / 1000;
  }

  return {
    createTextMeasurement,
  };
});
