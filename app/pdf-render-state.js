(function initPdfRenderStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPdfRenderState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPdfRenderStateModule() {
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function createPdfRenderState(options = {}) {
    const minOutputScale = Math.max(0.1, Number(options.minOutputScale) || 1);
    const maxOutputScale = Math.max(minOutputScale, Number(options.maxOutputScale) || 5);
    const scaleDelta = Math.max(0, Number(options.scaleDelta) || 0.05);
    let libraryPromise = null;
    const documentPromises = new Map();
    let lastOutputScale = 0;
    let scaleFramePending = false;

    function loadLibrary(loader) {
      if (libraryPromise) return libraryPromise;
      if (typeof loader !== "function") return Promise.reject(new Error("PDF library loader is required"));
      libraryPromise = Promise.resolve().then(loader);
      libraryPromise.catch(() => {
        libraryPromise = null;
      });
      return libraryPromise;
    }

    function getDocument(pdfjs, src, documentOptions = {}) {
      const key = String(src || "");
      if (documentPromises.has(key)) return documentPromises.get(key);
      const loadingTask = pdfjs.getDocument({
        url: key,
        ...documentOptions,
      });
      const promise = Promise.resolve(loadingTask?.promise).catch((error) => {
        documentPromises.delete(key);
        throw error;
      });
      documentPromises.set(key, promise);
      return promise;
    }

    function outputScale(input = {}) {
      const devicePixelRatio = Number(input.devicePixelRatio) || 1;
      const boardScale = Number(input.boardScale) || 1;
      return clamp(devicePixelRatio * boardScale, minOutputScale, maxOutputScale);
    }

    function renderKey(input = {}) {
      return [
        String(input.src || ""),
        input.mode === "page" ? "page" : "scroll",
        Math.max(1, Math.round(Number(input.page || 1)) || 1),
        Math.max(0, Math.floor(Number(input.width || 0) || 0)),
        Math.max(0, Math.floor(Number(input.height || 0) || 0)),
        Math.round((Number(input.outputScale) || 1) * 100),
      ].join("|");
    }

    function claimScaleRenderFrame(nextScale) {
      const scale = Number(nextScale) || 0;
      if (scaleFramePending) return false;
      if (Math.abs(scale - lastOutputScale) < scaleDelta) return false;
      lastOutputScale = scale;
      scaleFramePending = true;
      return true;
    }

    function finishScaleRenderFrame() {
      scaleFramePending = false;
    }

    function snapshot() {
      return {
        hasLibraryPromise: Boolean(libraryPromise),
        documentCount: documentPromises.size,
        lastOutputScale,
        scaleFramePending,
      };
    }

    return {
      loadLibrary,
      getDocument,
      outputScale,
      renderKey,
      claimScaleRenderFrame,
      finishScaleRenderFrame,
      snapshot,
    };
  }

  return { createPdfRenderState };
});
