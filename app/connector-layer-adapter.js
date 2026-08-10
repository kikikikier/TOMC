(function initConnectorLayerAdapterModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCConnectorLayerAdapter = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createConnectorLayerAdapterModule(root) {
  function fallbackCssEscape(value) {
    return String(value).replace(/["\\]/g, "\\$&");
  }

  function finiteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function createConnectorLayerAdapter(config = {}) {
    const cssEscape = typeof config.cssEscape === "function"
      ? config.cssEscape
      : (value) => (root.CSS?.escape ? root.CSS.escape(String(value)) : fallbackCssEscape(value));
    const offsetRoutePoints = typeof config.offsetRoutePoints === "function"
      ? config.offsetRoutePoints
      : (points) => points;
    const buildArrowPathD = typeof config.buildArrowPathD === "function"
      ? config.buildArrowPathD
      : () => "";
    const routePointsBounds = typeof config.routePointsBounds === "function"
      ? config.routePointsBounds
      : () => ({ x: 0, y: 0, width: 1, height: 1 });

    function layerBounds(layer, fallback = null) {
      return {
        x: finiteNumber(layer?.dataset?.boundsX, finiteNumber(fallback?.x, 0)),
        y: finiteNumber(layer?.dataset?.boundsY, finiteNumber(fallback?.y, 0)),
        width: Math.max(1, finiteNumber(layer?.dataset?.boundsWidth, finiteNumber(fallback?.width, 1))),
        height: Math.max(1, finiteNumber(layer?.dataset?.boundsHeight, finiteNumber(fallback?.height, 1))),
      };
    }

    function elementMap(layer) {
      if (!layer) return null;
      if (!layer.__tomcConnectorArrowElementsById) layer.__tomcConnectorArrowElementsById = new Map();
      return layer.__tomcConnectorArrowElementsById;
    }

    function arrowElements(layer, arrowId) {
      const map = elementMap(layer);
      if (!map || !arrowId) return null;
      if (map.has(arrowId)) return map.get(arrowId);
      const escaped = cssEscape(arrowId);
      const elements = {
        hitPath: layer.querySelector(`path.arrow-hit[data-arrow-id="${escaped}"]`),
        linePath: layer.querySelector(`path.arrow-line[data-arrow-id="${escaped}"]`),
        label: layer.querySelector(`text[data-arrow-id="${escaped}"]`),
      };
      if (!elements.hitPath && !elements.linePath) return null;
      map.set(arrowId, elements);
      return elements;
    }

    function applyArrowRoute(elements, arrow, route, bounds) {
      if (!elements || !route || !bounds) return false;
      const routePoints = offsetRoutePoints(route.points || [], bounds);
      const pathD = buildArrowPathD(routePoints);
      elements.hitPath?.setAttribute("d", pathD);
      elements.linePath?.setAttribute("d", pathD);
      const routeBounds = routePointsBounds(route.points || []);
      [elements.hitPath, elements.linePath, elements.label].filter(Boolean).forEach((item) => {
        item.dataset.routeX = String(routeBounds.x);
        item.dataset.routeY = String(routeBounds.y);
        item.dataset.routeWidth = String(routeBounds.width);
        item.dataset.routeHeight = String(routeBounds.height);
      });
      if (elements.label && route.label) {
        elements.label.setAttribute("x", route.label.x - bounds.x);
        elements.label.setAttribute("y", route.label.y - bounds.y - 8);
        elements.label.textContent = arrow?.label || "";
      }
      return true;
    }

    return {
      layerBounds,
      elementMap,
      arrowElements,
      applyArrowRoute,
    };
  }

  return { createConnectorLayerAdapter };
});
