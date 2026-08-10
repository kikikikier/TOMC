(function initBoardInteractionRoutingPolicy(global) {
  "use strict";

  function escapeCancelActive(input = {}) {
    return Boolean(
      input.placementToolActive ||
        input.drawActive ||
        input.inkStrokeActive ||
        input.inkBrushSizeDragActive ||
        input.latexBoardActive,
    );
  }

  function pointerMoveOwner(input = {}) {
    if (input.shapeDrawActive) return "shape-draw";
    if (input.objectDrawActive) return "object-draw";
    if (input.inkStrokeActive || input.inkBrushSizeDragActive) return "ink";
    if (input.marqueeActive) return "marquee";
    return "viewport-pan";
  }

  function pointerUpOwner(input = {}) {
    if (input.shapeDrawActive) return "shape-draw";
    if (input.objectDrawActive) return "object-draw";
    if (input.inkStrokeActive || input.inkBrushSizeDragActive) return "ink";
    if (input.marqueeActive) return "marquee";
    return "viewport-pan";
  }

  const api = {
    escapeCancelActive,
    pointerMoveOwner,
    pointerUpOwner,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCBoardInteractionRoutingPolicy = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
