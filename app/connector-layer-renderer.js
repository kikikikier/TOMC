(function initConnectorLayerRendererModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCConnectorLayerRenderer = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createConnectorLayerRendererModule(root) {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function safeBounds(bounds = {}) {
    return {
      x: Number(bounds.x) || 0,
      y: Number(bounds.y) || 0,
      width: Math.max(1, Number(bounds.width) || 1),
      height: Math.max(1, Number(bounds.height) || 1),
    };
  }

  function createConnectorLayerRenderer(config = {}) {
    const doc = config.document || root.document;
    const layerAdapter = config.layerAdapter;
    if (!doc?.createElementNS) throw new Error("Connector Layer Renderer requires a document adapter");
    if (!layerAdapter?.elementMap || !layerAdapter?.applyArrowRoute) {
      throw new Error("Connector Layer Renderer requires a connector layer adapter");
    }

    function svgElement(tagName) {
      return doc.createElementNS(SVG_NS, tagName);
    }

    function addMarker(defs, id, fill) {
      const marker = svgElement("marker");
      marker.setAttribute("id", id);
      marker.setAttribute("markerWidth", "10");
      marker.setAttribute("markerHeight", "8");
      marker.setAttribute("refX", "9");
      marker.setAttribute("refY", "4");
      marker.setAttribute("orient", "auto");
      const path = svgElement("path");
      path.setAttribute("d", "M0,0 L10,4 L0,8 Z");
      path.setAttribute("fill", fill);
      marker.appendChild(path);
      defs.appendChild(marker);
      return marker;
    }

    function appendMarkers(layer) {
      const defs = svgElement("defs");
      addMarker(defs, "arrowhead", "#27313a");
      addMarker(defs, "arrowhead-selected", "#2563eb");
      layer.appendChild(defs);
      return defs;
    }

    function createLayer(boundsInput) {
      const bounds = safeBounds(boundsInput);
      const layer = svgElement("svg");
      layer.classList.add("connector-layer");
      layer.setAttribute("width", bounds.width);
      layer.setAttribute("height", bounds.height);
      layer.style.left = `${bounds.x}px`;
      layer.style.top = `${bounds.y}px`;
      layer.dataset.boundsX = String(bounds.x);
      layer.dataset.boundsY = String(bounds.y);
      layer.dataset.boundsWidth = String(bounds.width);
      layer.dataset.boundsHeight = String(bounds.height);
      layer.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
      appendMarkers(layer);
      return { layer, bounds };
    }

    function bindArrowEvents(element, arrow, callbacks = {}) {
      if (typeof callbacks.onPointerDown === "function") {
        element.addEventListener("pointerdown", (event) => callbacks.onPointerDown(arrow, event));
      }
      if (typeof callbacks.onDoubleClick === "function") {
        element.addEventListener("dblclick", (event) => callbacks.onDoubleClick(arrow, event));
      }
    }

    function createHitPath(layer, arrow, selected, callbacks) {
      const hitPath = svgElement("path");
      hitPath.classList.add("arrow-hit");
      if (selected) hitPath.classList.add("selected");
      hitPath.dataset.arrowId = arrow.id;
      hitPath.setAttribute("stroke", "transparent");
      hitPath.setAttribute("stroke-width", "18");
      hitPath.setAttribute("fill", "none");
      bindArrowEvents(hitPath, arrow, callbacks);
      layer.appendChild(hitPath);
      return hitPath;
    }

    function createLinePath(layer, arrow, selected) {
      const linePath = svgElement("path");
      linePath.classList.add("arrow-line");
      if (selected) linePath.classList.add("selected");
      linePath.dataset.arrowId = arrow.id;
      linePath.setAttribute("stroke", "#27313a");
      linePath.setAttribute("stroke-width", "2.5");
      linePath.setAttribute("fill", "none");
      linePath.setAttribute("marker-end", selected ? "url(#arrowhead-selected)" : "url(#arrowhead)");
      layer.appendChild(linePath);
      return linePath;
    }

    function createLabel(layer, arrow, selected, callbacks) {
      if (!arrow.label) return null;
      const label = svgElement("text");
      label.classList.add("arrow-label");
      if (selected) label.classList.add("selected");
      label.dataset.arrowId = arrow.id;
      label.setAttribute("text-anchor", "middle");
      label.textContent = arrow.label;
      label.style.pointerEvents = "auto";
      label.style.cursor = "text";
      bindArrowEvents(label, arrow, callbacks);
      layer.appendChild(label);
      return label;
    }

    function renderLayer(compiled = {}, options = {}) {
      const { layer, bounds } = createLayer(compiled.bounds);
      const elementMap = layerAdapter.elementMap(layer);
      const callbacks = {
        onPointerDown: options.onPointerDown,
        onDoubleClick: options.onDoubleClick,
      };
      (compiled.arrows || []).forEach((arrow) => {
        const selected = Boolean(options.isSelected?.(arrow));
        const route = options.routeForArrow?.(arrow, { selected }) || null;
        const elements = {
          hitPath: createHitPath(layer, arrow, selected, callbacks),
          linePath: createLinePath(layer, arrow, selected),
          label: createLabel(layer, arrow, selected, callbacks),
        };
        layerAdapter.applyArrowRoute(elements, arrow, route, bounds);
        elementMap?.set(arrow.id, elements);
      });
      return layer;
    }

    return {
      renderLayer,
      createLayer,
      appendMarkers,
    };
  }

  return { createConnectorLayerRenderer };
});
