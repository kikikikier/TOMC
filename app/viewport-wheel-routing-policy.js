(function initViewportWheelRoutingPolicy(global) {
  "use strict";

  function wheelOwner(input = {}) {
    const modifiedZoom = Boolean(input.ctrlKey || input.metaKey);
    const viewportIntent = input.viewportIntent === "pan" ? "pan" : "zoom";

    if (!modifiedZoom && input.pdfPageTarget && input.pdfMode === "page") return "pdf-page";
    if (!modifiedZoom && input.pdfScrollTarget && input.pdfMode === "scroll") return "pdf-scroll";
    if (input.tableGridScrollable) return "table-grid";
    return viewportIntent === "pan" ? "viewport-pan" : "viewport-zoom";
  }

  const api = Object.freeze({
    wheelOwner,
  });

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TOMCViewportWheelRoutingPolicy = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
