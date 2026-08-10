(function initBoardSelectionState(global) {
  "use strict";

  function normalizeId(id) {
    const value = String(id ?? "").trim();
    return value || null;
  }

  function normalizeIds(ids) {
    const result = [];
    const seen = new Set();
    (Array.isArray(ids) ? ids : []).forEach((id) => {
      const value = normalizeId(id);
      if (!value || seen.has(value)) return;
      seen.add(value);
      result.push(value);
    });
    return result;
  }

  function createBoardSelectionState(initial = {}) {
    let nodeIds = normalizeIds(initial.selectedIds || (initial.selectedId ? [initial.selectedId] : []));
    let arrowIds = normalizeIds(initial.selectedArrowIds || (initial.selectedArrowId ? [initial.selectedArrowId] : []));

    function selectedId() {
      return nodeIds.length === 1 && arrowIds.length === 0 ? nodeIds[0] : null;
    }

    function selectedArrowId() {
      return arrowIds.length === 1 && nodeIds.length === 0 ? arrowIds[0] : null;
    }

    function snapshot() {
      const nodePrimary = selectedId();
      const arrowPrimary = selectedArrowId();
      return {
        selectedId: nodePrimary,
        selectedIds: nodeIds.slice(),
        selectedArrowId: arrowPrimary,
        selectedArrowIds: arrowIds.slice(),
        nodeCount: nodeIds.length,
        arrowCount: arrowIds.length,
        total: nodeIds.length + arrowIds.length,
        sourceSyncId: arrowPrimary || nodePrimary || null,
      };
    }

    function replace(nextNodeIds = [], nextArrowIds = []) {
      nodeIds = normalizeIds(nextNodeIds);
      arrowIds = normalizeIds(nextArrowIds);
      return snapshot();
    }

    function selectNode(id) {
      const value = normalizeId(id);
      return replace(value ? [value] : [], []);
    }

    function selectNodes(ids) {
      return replace(ids, []);
    }

    function selectArrow(id) {
      const value = normalizeId(id);
      return replace([], value ? [value] : []);
    }

    function selectMixed(input = {}) {
      return replace(input.nodeIds || [], input.arrowIds || []);
    }

    function clear() {
      return replace([], []);
    }

    function toggleNode(id) {
      const value = normalizeId(id);
      if (!value) return snapshot();
      const next = nodeIds.includes(value)
        ? nodeIds.filter((item) => item !== value)
        : [...nodeIds, value];
      return replace(next, arrowIds);
    }

    function toggleArrow(id) {
      const value = normalizeId(id);
      if (!value) return snapshot();
      const next = arrowIds.includes(value)
        ? arrowIds.filter((item) => item !== value)
        : [...arrowIds, value];
      return replace(nodeIds, next);
    }

    return {
      snapshot,
      selectNode,
      selectNodes,
      selectArrow,
      selectMixed,
      clear,
      toggleNode,
      toggleArrow,
      selectedNodeSet: () => new Set(nodeIds),
      selectedArrowSet: () => new Set(arrowIds),
    };
  }

  const api = { createBoardSelectionState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCBoardSelectionState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
