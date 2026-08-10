(function initBoardOperationMetadataModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardOperationMetadata = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardOperationMetadataModule() {
  function createBoardOperationMetadata(options = {}) {
    const blockIdFromSource = typeof options.blockIdFromSource === "function"
      ? options.blockIdFromSource
      : defaultBlockIdFromSource;
    return {
      objectIds(op) {
        return objectIds(op, blockIdFromSource);
      },
      objectKind,
      telemetryPayload(op) {
        return telemetryPayload(op, blockIdFromSource);
      },
      searchText(op) {
        return searchText(op, blockIdFromSource);
      },
      targetLabel,
      targetsAvailable,
    };
  }

  function objectIds(op, blockIdFromSource = defaultBlockIdFromSource) {
    if (!op) return [];
    if (op.objectId) return [op.objectId];
    if (Array.isArray(op.ids)) return compactIds(op.ids);
    if (Array.isArray(op.moves)) return compactIds(op.moves.map((move) => move.objectId || move.id));
    if (Array.isArray(op.removedSources)) return sourceItemIds(op.removedSources, blockIdFromSource);
    if (Array.isArray(op.restoredSources)) return sourceItemIds(op.restoredSources, blockIdFromSource);
    const blockId = op.block ? blockIdFromSource(op.block) : "";
    return blockId ? [blockId] : [];
  }

  function objectKind(op) {
    if (!op) return "object";
    if (op.type?.startsWith("table.")) return "table";
    if (op.type?.startsWith("arrow.")) return "arrow";
    if (op.type?.startsWith("media.")) return "media";
    if (op.block) return blockTypeFromSource(op.block);
    return "object";
  }

  function telemetryPayload(op, blockIdFromSource = defaultBlockIdFromSource) {
    const ids = objectIds(op, blockIdFromSource);
    return {
      operationType: op?.type || "unknown",
      objectId: ids.length === 1 ? ids[0] : "",
      objectKind: objectKind(op),
      metrics: {
        objectCount: ids.length || 1,
      },
    };
  }

  function searchText(op, blockIdFromSource = defaultBlockIdFromSource) {
    return `${op?.type || ""} ${objectIds(op, blockIdFromSource).join(" ")}`.trim().toLowerCase();
  }

  function targetLabel(op) {
    if (op?.objectId) return `#${op.objectId}`;
    if (Array.isArray(op?.ids) && op.ids.length) return op.ids.length === 1 ? `#${op.ids[0]}` : `${op.ids.length} ids`;
    if (Array.isArray(op?.moves) && op.moves.length) {
      const firstId = op.moves[0].objectId || op.moves[0].id;
      return op.moves.length === 1 && firstId ? `#${firstId}` : `${op.moves.length} objects`;
    }
    return "";
  }

  function targetsAvailable(op, hasBlock) {
    if (!op || !op.type || typeof hasBlock !== "function") return false;
    if (op.type === "object.create" || op.type === "object.restore" || op.type === "arrow.create") return true;
    if (op.type === "media.attach" && op.block) return true;
    if (Array.isArray(op.moves)) return op.moves.every((move) => hasBlock(move.objectId || move.id));
    if (Array.isArray(op.ids)) return op.ids.every((id) => hasBlock(id));
    if (op.objectId) return Boolean(hasBlock(op.objectId));
    return true;
  }

  function sourceItemIds(items, blockIdFromSource) {
    return compactIds(items.map((item) => item.id || (item.source ? blockIdFromSource(item.source) : "")));
  }

  function compactIds(ids) {
    return ids.map((id) => String(id || "").trim()).filter(Boolean);
  }

  function blockTypeFromSource(block) {
    const match = String(block || "").match(/^:::\s*([A-Za-z0-9_-]+)/);
    return match?.[1] || "object";
  }

  function defaultBlockIdFromSource(blockSource) {
    const text = String(blockSource || "").trim();
    if (!text) return "";
    const firstLine = text.split("\n", 1)[0] || "";
    const match = firstLine.match(/(?:^|\s)#([A-Za-z][\w-]*)(?=\s|$)/);
    return match ? match[1] : "";
  }

  return {
    createBoardOperationMetadata,
    objectIds,
    objectKind,
    telemetryPayload,
    searchText,
    targetLabel,
    targetsAvailable,
  };
});
