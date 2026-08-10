(function initSceneIndexModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCSceneIndex = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createSceneIndexModule() {
  const DEFAULT_CELL_SIZE = 640;
  const DEFAULT_ARROW_ROUTE_QUERY_PAD = 320;

  function createSceneIndexController(options = {}) {
    const cellSize = Math.max(64, Number(options.cellSize) || DEFAULT_CELL_SIZE);
    const nodeRect = typeof options.nodeRect === "function" ? options.nodeRect : defaultNodeRect;
    const buildArrowNodeIndex = typeof options.buildArrowNodeIndex === "function"
      ? options.buildArrowNodeIndex
      : defaultBuildArrowNodeIndex;
    const arrowRouteQueryRect = typeof options.arrowRouteQueryRect === "function"
      ? options.arrowRouteQueryRect
      : (arrow) => defaultArrowRouteQueryRect(arrow, options.arrowRouteQueryPad);
    const rectsOverlap = typeof options.rectsOverlap === "function" ? options.rectsOverlap : defaultRectsOverlap;
    const expandRect = typeof options.expandRect === "function" ? options.expandRect : defaultExpandRect;

    function createSceneIndex(nodes = [], arrows = []) {
      const safeNodes = Array.isArray(nodes) ? nodes : [];
      const safeArrows = Array.isArray(arrows) ? arrows : [];
      return {
        nodeById: new Map(safeNodes.map((node) => [node.id, node])),
        arrowById: new Map(safeArrows.map((arrow) => [arrow.id, arrow])),
        arrowIdsByNodeId: buildArrowNodeIndex(safeArrows),
        spatialNodes: createSpatialNodeIndex(safeNodes),
        spatialArrowRoutes: createSpatialArrowRouteIndex(safeArrows),
      };
    }

    function createSpatialNodeIndex(nodes = []) {
      const cells = new Map();
      const entries = new Map();
      nodes.forEach((node) => {
        if (!node?.id || node.type === "origin") return;
        const rect = nodeRect(node);
        const entry = { id: node.id, node, rect };
        entries.set(node.id, entry);
        rectCellKeys(rect).forEach((key) => {
          if (!cells.has(key)) cells.set(key, new Set());
          cells.get(key).add(entry);
        });
      });
      return { cells, entries, cellSize };
    }

    function createSpatialArrowRouteIndex(arrows = []) {
      const cells = new Map();
      const entries = new Map();
      arrows.forEach((arrow) => {
        if (!arrow?.id) return;
        const rect = arrowRouteQueryRect(arrow);
        const entry = { id: arrow.id, arrow, rect };
        entries.set(arrow.id, entry);
        rectCellKeys(rect).forEach((key) => {
          if (!cells.has(key)) cells.set(key, new Set());
          cells.get(key).add(entry);
        });
      });
      return { cells, entries, cellSize };
    }

    function rectCellKeys(rect) {
      const range = rectCellRange(rect);
      const keys = [];
      for (let x = range.minX; x <= range.maxX; x += 1) {
        for (let y = range.minY; y <= range.maxY; y += 1) {
          keys.push(`${x}:${y}`);
        }
      }
      return keys;
    }

    function rectCellRange(rect) {
      const safe = {
        x: Number(rect?.x) || 0,
        y: Number(rect?.y) || 0,
        width: Math.max(1, Number(rect?.width) || 1),
        height: Math.max(1, Number(rect?.height) || 1),
      };
      return {
        minX: Math.floor(safe.x / cellSize),
        maxX: Math.floor((safe.x + safe.width) / cellSize),
        minY: Math.floor(safe.y / cellSize),
        maxY: Math.floor((safe.y + safe.height) / cellSize),
      };
    }

    function spatialNodeQuery(index, rect, options = {}) {
      const spatial = index?.spatialNodes || index;
      if (!spatial?.cells) return [];
      const excluded = options.excludeIds instanceof Set ? options.excludeIds : new Set(options.excludeIds || []);
      const result = new Map();
      rectCellKeys(rect).forEach((key) => {
        spatial.cells.get(key)?.forEach((entry) => {
          if (!entry?.id || excluded.has(entry.id)) return;
          if (!rectsOverlap(rect, entry.rect)) return;
          result.set(entry.id, entry.node);
        });
      });
      return [...result.values()];
    }

    function spatialArrowRouteQuery(index, rect) {
      const spatial = index?.spatialArrowRoutes || index;
      if (!spatial?.cells) return [];
      const result = new Map();
      rectCellKeys(rect).forEach((key) => {
        spatial.cells.get(key)?.forEach((entry) => {
          if (!entry?.id || !rectsOverlap(rect, entry.rect)) return;
          result.set(entry.id, entry.arrow);
        });
      });
      return [...result.values()];
    }

    function sceneNodesNearRect(compiled, rect, pad = 0, options = {}) {
      const queryRect = expandRect(rect, Math.max(0, Number(pad) || 0));
      if (compiled?.index?.spatialNodes) return spatialNodeQuery(compiled.index, queryRect, options);
      const excluded = options.excludeIds instanceof Set ? options.excludeIds : new Set(options.excludeIds || []);
      return (compiled?.nodes || []).filter((node) => {
        if (!node || node.type === "origin" || excluded.has(node.id)) return false;
        return rectsOverlap(queryRect, nodeRect(node));
      });
    }

    return {
      createSceneIndex,
      createSpatialNodeIndex,
      createSpatialArrowRouteIndex,
      rectCellKeys,
      rectCellRange,
      spatialNodeQuery,
      spatialArrowRouteQuery,
      sceneNodesNearRect,
    };
  }

  function defaultNodeRect(node) {
    return {
      x: Number(node?.x) || 0,
      y: Number(node?.y) || 0,
      width: Math.max(1, Number(node?.width) || 1),
      height: Math.max(1, Number(node?.height) || 1),
    };
  }

  function defaultPointRefNodeId(value) {
    return String(value || "").match(/^([A-Za-z][\w-]*)\./)?.[1] || "";
  }

  function defaultBuildArrowNodeIndex(arrows = []) {
    const index = new Map();
    arrows.forEach((arrow) => {
      [defaultPointRefNodeId(arrow?.from), defaultPointRefNodeId(arrow?.to)]
        .filter(Boolean)
        .forEach((nodeId) => {
          if (!index.has(nodeId)) index.set(nodeId, new Set());
          index.get(nodeId).add(arrow.id);
        });
    });
    return index;
  }

  function defaultFinitePoint(point) {
    return {
      x: Number.isFinite(point?.x) ? point.x : 0,
      y: Number.isFinite(point?.y) ? point.y : 0,
    };
  }

  function defaultRoutePointsBounds(points, pad = 0) {
    const safePoints = (points || []).map(defaultFinitePoint);
    if (!safePoints.length) return { x: 0, y: 0, width: 1, height: 1 };
    const xs = safePoints.map((point) => point.x);
    const ys = safePoints.map((point) => point.y);
    const amount = Math.max(0, Number(pad) || 0);
    const minX = Math.min(...xs) - amount;
    const minY = Math.min(...ys) - amount;
    const maxX = Math.max(...xs) + amount;
    const maxY = Math.max(...ys) + amount;
    return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
  }

  function defaultArrowRouteQueryRect(arrow, pad = DEFAULT_ARROW_ROUTE_QUERY_PAD) {
    return defaultRoutePointsBounds([arrow?.fromPoint, arrow?.toPoint], Math.max(0, Number(pad) || DEFAULT_ARROW_ROUTE_QUERY_PAD));
  }

  function defaultRectsOverlap(a, b) {
    if (!a || !b) return false;
    return (
      a.x <= b.x + b.width &&
      a.x + a.width >= b.x &&
      a.y <= b.y + b.height &&
      a.y + a.height >= b.y
    );
  }

  function defaultExpandRect(rect, pad = 0) {
    const amount = Math.max(0, Number(pad) || 0);
    const safe = defaultNodeRect(rect);
    return {
      x: safe.x - amount,
      y: safe.y - amount,
      width: safe.width + amount * 2,
      height: safe.height + amount * 2,
    };
  }

  return { createSceneIndexController };
});
