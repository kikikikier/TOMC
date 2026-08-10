(function initBoardOperationsModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardOperations = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardOperationsModule() {
  function createBoardOperations(options = {}) {
    const boardDocument = options.boardDocument || options.BoardDocumentModule || null;
    if (!boardDocument) throw new Error("BoardOperations requires a BoardDocument module");
    const helpers = {
      roundCoord: typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord,
      parseCellAddress: typeof options.parseCellAddress === "function" ? options.parseCellAddress : parseCellAddress,
      tableDataForNode: typeof options.tableDataForNode === "function" ? options.tableDataForNode : tableDataForNode,
      normalizeTableData: typeof options.normalizeTableData === "function" ? options.normalizeTableData : normalizeTableData,
      serializeTableData: typeof options.serializeTableData === "function" ? options.serializeTableData : serializeTableData,
      tableColumnCount: typeof options.tableColumnCount === "function" ? options.tableColumnCount : tableColumnCount,
      formatTrackSizes: typeof options.formatTrackSizes === "function" ? options.formatTrackSizes : formatTrackSizes,
    };
    return {
      apply(source, operation, context = {}) {
        return applyOperation(String(source || ""), operation || {}, { boardDocument, ...helpers, ...context });
      },
      invert,
      primaryTarget,
      affectedIds,
    };
  }

  function applyOperation(source, op, context) {
    let next = source;
    const applyResult = (result) => {
      if (!result || !result.changed) return;
      next = result.source;
    };
    const node = () => findNode(context.scene, op.objectId);
    const updatePosition = (targetNode, x, y) => {
      applyResult(context.boardDocument.updateNodePositions(next, [{ objectId: targetNode.id, x, y, node: targetNode }], {
        layoutScene: context.scene,
        roundCoord: context.roundCoord,
      }));
    };
    const setHeaderCall = (id, key, value) => {
      applyResult(context.boardDocument.setHeaderCall(next, id, key, value));
    };
    const setHeaderKey = (id, key, value, quoted = false) => {
      applyResult(context.boardDocument.setHeaderKey(next, id, key, value, quoted));
    };
    const replaceContent = (id, content) => {
      applyResult(context.boardDocument.replaceBlockContent(next, id, content));
    };

    if (op.type === "object.create" || op.type === "arrow.create") {
      next = appendBlock(next, op.block);
    } else if (op.type === "object.restore") {
      const blocks = (op.restoredSources || op.sources || [])
        .map((item) => String(item.source || item || "").trim())
        .filter(Boolean);
      if (blocks.length) next = appendBlock(next, blocks.join("\n\n"));
    } else if (op.type === "object.delete") {
      const ids = Array.isArray(op.ids) ? op.ids : op.objectId ? [op.objectId] : [];
      ids.forEach((id) => applyResult(context.boardDocument.removeBlock(next, id)));
    } else if (op.type === "object.move") {
      const moves = Array.isArray(op.moves) ? op.moves : op.objectId ? [op] : [];
      applyResult(context.boardDocument.updateNodePositions(next, moves, {
        layoutScene: context.scene,
        roundCoord: context.roundCoord,
      }));
    } else if (op.type === "object.update") {
      const props = op.props || op.patch;
      if (op.objectId && props) {
        const quoted = new Set(op.quoted || []);
        Object.entries(props).forEach(([key, value]) => setHeaderKey(op.objectId, key, value, quoted.has(key)));
      }
    } else if (op.type === "object.content.update") {
      if (op.objectId) replaceContent(op.objectId, op.nextContent ?? op.content ?? "");
    } else if (op.type === "object.content.layout.update") {
      if (op.objectId) {
        const currentNode = node();
        replaceContent(op.objectId, op.nextContent ?? op.content ?? "");
        if (currentNode && isFiniteNumber(op.x) && isFiniteNumber(op.y)) updatePosition(currentNode, Number(op.x), Number(op.y));
        if (isFiniteNumber(op.width) && isFiniteNumber(op.height)) {
          setHeaderCall(op.objectId, "size", `${context.roundCoord(op.width)},${context.roundCoord(op.height)}`);
        }
      }
    } else if (op.type === "object.resize") {
      if (op.objectId) {
        const currentNode = node();
        if (currentNode && isFiniteNumber(op.x) && isFiniteNumber(op.y)) updatePosition(currentNode, Number(op.x), Number(op.y));
        if (isFiniteNumber(op.width) && isFiniteNumber(op.height)) {
          setHeaderCall(op.objectId, "size", `${context.roundCoord(op.width)},${context.roundCoord(op.height)}`);
        }
        if (Array.isArray(op.colWidths)) setHeaderCall(op.objectId, "colWidths", context.formatTrackSizes(op.colWidths));
        if (Array.isArray(op.rowHeights)) setHeaderCall(op.objectId, "rowHeights", context.formatTrackSizes(op.rowHeights));
      }
    } else if (op.type === "object.rotate") {
      if (op.objectId) setHeaderKey(op.objectId, "rotate", context.roundCoord(op.rotate ?? op.value ?? 0));
    } else if (op.type === "table.cell.update") {
      applyTableCellUpdate(next, op, context, (source) => { next = source; });
    } else if (op.type === "table.structure.update") {
      if (op.objectId) {
        const currentNode = node();
        if (currentNode && (isFiniteNumber(op.x) || isFiniteNumber(op.y))) {
          updatePosition(
            currentNode,
            isFiniteNumber(op.x) ? Number(op.x) : Number(currentNode.x),
            isFiniteNumber(op.y) ? Number(op.y) : Number(currentNode.y),
          );
        }
        if (Array.isArray(op.data)) replaceContent(op.objectId, context.serializeTableData(op.data));
        if (Number.isFinite(op.rows)) setHeaderKey(op.objectId, "rows", op.rows);
        if (Number.isFinite(op.cols)) setHeaderKey(op.objectId, "cols", op.cols);
        if (Array.isArray(op.colWidths)) setHeaderCall(op.objectId, "colWidths", context.formatTrackSizes(op.colWidths));
        if (Array.isArray(op.rowHeights)) setHeaderCall(op.objectId, "rowHeights", context.formatTrackSizes(op.rowHeights));
        if (op.width || op.height) setHeaderCall(op.objectId, "size", `${context.roundCoord(op.width || 1)},${context.roundCoord(op.height || 1)}`);
        if ("tableDisplay" in op) setHeaderKey(op.objectId, "tableDisplay", op.tableDisplay || null);
      }
    } else if (op.type === "table.layout.update") {
      const currentNode = node();
      if (currentNode && currentNode.type === "table") {
        if (Array.isArray(op.colWidths)) setHeaderCall(op.objectId, "colWidths", context.formatTrackSizes(op.colWidths));
        if (Array.isArray(op.rowHeights)) setHeaderCall(op.objectId, "rowHeights", context.formatTrackSizes(op.rowHeights));
        if (op.width || op.height) {
          const width = op.width || currentNode.width;
          const height = op.height || currentNode.height;
          setHeaderCall(op.objectId, "size", `${context.roundCoord(width)},${context.roundCoord(height)}`);
        }
      }
    } else if (op.type === "media.attach") {
      if (op.block) {
        next = appendBlock(next, op.block);
      } else if (op.objectId && op.src) {
        setHeaderKey(op.objectId, "src", op.src, true);
      }
    } else if (op.type === "media.crop") {
      if (op.objectId) {
        const currentNode = node();
        if (currentNode && isFiniteNumber(op.x) && isFiniteNumber(op.y)) updatePosition(currentNode, Number(op.x), Number(op.y));
        if (isFiniteNumber(op.width) && isFiniteNumber(op.height)) {
          setHeaderCall(op.objectId, "size", `${context.roundCoord(op.width)},${context.roundCoord(op.height)}`);
        }
        setHeaderCall(op.objectId, "crop", op.crop || "0,0,1,1");
      }
    } else if (op.type === "media.playback") {
      if (op.objectId) {
        mediaPlaybackKeys().forEach((key) => {
          if (key in op) setHeaderKey(op.objectId, key, op[key]);
        });
      }
    } else {
      throw new Error(`Unsupported operation ${op.type}`);
    }

    return {
      source: next,
      changed: next !== source,
      affectedIds: affectedIds(op),
      inverse: invert(op),
      primaryTarget: primaryTarget(op),
    };
  }

  function applyTableCellUpdate(source, op, context, setSource) {
    const currentNode = findNode(context.scene, op.objectId);
    if (!currentNode || currentNode.type !== "table") return;
    const data = context.tableDataForNode(currentNode);
    const rowIndex = Number.isFinite(op.rowIndex) ? op.rowIndex : context.parseCellAddress(op.address)?.row;
    const colIndex = Number.isFinite(op.colIndex) ? op.colIndex : context.parseCellAddress(op.address)?.col;
    if (!Number.isFinite(rowIndex) || !Number.isFinite(colIndex)) return;
    if (!data[rowIndex]) data[rowIndex] = [];
    data[rowIndex][colIndex] = op.nextValue ?? "";
    const normalized = context.normalizeTableData(data);
    let next = source;
    const contentResult = context.boardDocument.replaceBlockContent(next, op.objectId, context.serializeTableData(normalized));
    if (contentResult.changed) next = contentResult.source;
    const rowsResult = context.boardDocument.setHeaderKey(next, op.objectId, "rows", normalized.length);
    if (rowsResult.changed) next = rowsResult.source;
    const colsResult = context.boardDocument.setHeaderKey(next, op.objectId, "cols", context.tableColumnCount(normalized));
    if (colsResult.changed) next = colsResult.source;
    if (next !== source) setSource(next);
  }

  function invert(op) {
    if (!op || op.historyAction) return null;
    if (op.type === "object.create" || op.type === "arrow.create") {
      const id = op.objectId || blockIdFromSource(op.block);
      return id ? { type: "object.delete", ids: [id] } : null;
    }
    if (op.type === "object.delete") {
      const sources = (op.removedSources || []).filter((item) => item.source);
      return sources.length ? { type: "object.restore", restoredSources: sources } : null;
    }
    if (op.type === "object.restore") {
      const ids = (op.restoredSources || []).map((item) => item.id || blockIdFromSource(item.source)).filter(Boolean);
      return ids.length ? { type: "object.delete", ids } : null;
    }
    if (op.type === "object.move") {
      const moves = (Array.isArray(op.moves) ? op.moves : [op]).map((move) => ({
        objectId: move.objectId || move.id,
        previousX: move.x,
        previousY: move.y,
        x: move.previousX,
        y: move.previousY,
      })).filter((move) => move.objectId && isFiniteNumber(move.x) && isFiniteNumber(move.y));
      return moves.length ? { type: "object.move", moves, preserved: op.preserved } : null;
    }
    if (op.type === "object.resize") {
      const previous = op.previous || {};
      if (!isFiniteNumber(previous.width) || !isFiniteNumber(previous.height)) return null;
      return {
        type: "object.resize",
        objectId: op.objectId,
        previous: { x: op.x, y: op.y, width: op.width, height: op.height, colWidths: op.colWidths, rowHeights: op.rowHeights },
        x: previous.x,
        y: previous.y,
        width: previous.width,
        height: previous.height,
        colWidths: previous.colWidths,
        rowHeights: previous.rowHeights,
      };
    }
    if (op.type === "object.rotate") {
      const previous = op.previous || {};
      return isFiniteNumber(previous.rotate)
        ? { type: "object.rotate", objectId: op.objectId, previous: { rotate: op.rotate }, rotate: previous.rotate }
        : null;
    }
    if (op.type === "object.update") {
      return op.previous
        ? { type: "object.update", objectId: op.objectId, previous: op.props || op.patch, props: op.previous, quoted: op.quoted || [] }
        : null;
    }
    if (op.type === "object.content.layout.update") {
      const previous = op.previous || {};
      if (!op.objectId || !previous) return null;
      return {
        type: "object.content.layout.update",
        objectId: op.objectId,
        previousContent: op.nextContent ?? op.content ?? "",
        nextContent: op.previousContent ?? "",
        previous: { x: op.x, y: op.y, width: op.width, height: op.height },
        x: previous.x,
        y: previous.y,
        width: previous.width,
        height: previous.height,
      };
    }
    if (op.type === "object.content.update") {
      return {
        type: "object.content.update",
        objectId: op.objectId,
        previousContent: op.nextContent ?? op.content ?? "",
        nextContent: op.previousContent ?? "",
      };
    }
    if (op.type === "table.cell.update") {
      return {
        type: "table.cell.update",
        objectId: op.objectId,
        address: op.address,
        rowIndex: op.rowIndex,
        colIndex: op.colIndex,
        previousValue: op.nextValue,
        nextValue: op.previousValue ?? "",
      };
    }
    if (op.type === "table.structure.update") {
      const previous = op.previous || {};
      return previous.data
        ? {
            type: "table.structure.update",
            objectId: op.objectId,
            previous: { data: op.data, rows: op.rows, cols: op.cols, colWidths: op.colWidths, rowHeights: op.rowHeights, width: op.width, height: op.height, x: op.x, y: op.y, tableDisplay: op.tableDisplay },
            data: previous.data,
            rows: previous.rows,
            cols: previous.cols,
            colWidths: previous.colWidths,
            rowHeights: previous.rowHeights,
            width: previous.width,
            height: previous.height,
            x: previous.x,
            y: previous.y,
            tableDisplay: previous.tableDisplay,
          }
        : null;
    }
    if (op.type === "table.layout.update") {
      const previous = op.previous || {};
      if (!previous.colWidths && !previous.rowHeights && !previous.width && !previous.height) return null;
      return {
        type: "table.layout.update",
        objectId: op.objectId,
        previous: { colWidths: op.colWidths, rowHeights: op.rowHeights, width: op.width, height: op.height },
        colWidths: previous.colWidths,
        rowHeights: previous.rowHeights,
        width: previous.width,
        height: previous.height,
      };
    }
    if (op.type === "media.attach") {
      if (op.block) {
        const id = op.objectId || blockIdFromSource(op.block);
        return id ? { type: "object.delete", ids: [id] } : null;
      }
      return op.previous
        ? { type: "media.attach", objectId: op.objectId, previous: { src: op.src }, src: op.previous.src || "" }
        : null;
    }
    if (op.type === "media.crop") {
      const previous = op.previous || {};
      return previous.crop
        ? {
            type: "media.crop",
            objectId: op.objectId,
            previous: { crop: op.crop, x: op.x, y: op.y, width: op.width, height: op.height },
            crop: previous.crop,
            x: previous.x,
            y: previous.y,
            width: previous.width,
            height: previous.height,
          }
        : null;
    }
    if (op.type === "media.playback") {
      const previous = op.previous || {};
      if (!op.objectId || !Object.keys(previous).length) return null;
      const nextPrevious = {};
      const next = {
        type: "media.playback",
        objectId: op.objectId,
        previous: nextPrevious,
      };
      mediaPlaybackKeys().forEach((key) => {
        if (key in op) nextPrevious[key] = op[key];
        if (key in previous) next[key] = previous[key];
      });
      return next;
    }
    return null;
  }

  function mediaPlaybackKeys() {
    return ["playback", "playhead", "playbackAt", "muted", "volume", "mediaMode", "hasAudio"];
  }

  function affectedIds(op) {
    if (!op) return [];
    if (op.objectId) return [op.objectId];
    if (Array.isArray(op.ids)) return op.ids.filter(Boolean);
    if (Array.isArray(op.moves)) return op.moves.map((move) => move.objectId || move.id).filter(Boolean);
    if (Array.isArray(op.removedSources)) return op.removedSources.map((item) => item.id || blockIdFromSource(item.source)).filter(Boolean);
    if (Array.isArray(op.restoredSources)) return op.restoredSources.map((item) => item.id || blockIdFromSource(item.source)).filter(Boolean);
    return [];
  }

  function primaryTarget(op) {
    if (!op) return "";
    if (op.objectId) return op.objectId;
    if (Array.isArray(op.moves) && op.moves[0]?.objectId) return op.moves[0].objectId;
    if (Array.isArray(op.ids) && op.ids.length === 1) return op.ids[0];
    if (Array.isArray(op.restoredSources) && op.restoredSources.length === 1) return op.restoredSources[0].id || blockIdFromSource(op.restoredSources[0].source);
    return "";
  }

  function appendBlock(source, block) {
    const text = String(source || "");
    const content = String(block || "").trim();
    if (!content) return text;
    return `${text.trimEnd()}\n\n${content}\n`;
  }

  function findNode(scene, objectId) {
    return scene?.nodes?.find((item) => item.id === objectId) || null;
  }

  function blockIdFromSource(blockSource) {
    const text = String(blockSource || "").trim();
    if (!text) return "";
    const firstLine = text.split("\n", 1)[0] || "";
    const match = firstLine.match(/(?:^|\s)#([A-Za-z][\w-]*)(?=\s|$)/);
    return match ? match[1] : "";
  }

  function tableDataForNode(node) {
    const rows = Math.max(1, Number(node?.rows) || 0);
    const cols = Math.max(1, Number(node?.cols) || 0);
    return normalizeTableData(parseTableCsv(node?.content || ""), rows, cols);
  }

  function parseTableCsv(content) {
    const rows = [];
    String(content || "").split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      rows.push(splitCsvRow(line));
    });
    return rows.length ? rows : [["Topic", "Owner", "Status"], ["Research", "", "Open"], ["Draft", "", "Next"], ["Review", "", ""]];
  }

  function splitCsvRow(line) {
    const cells = [];
    let current = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (char === "\"") {
        if (quoted && line[index + 1] === "\"") {
          current += "\"";
          index += 1;
        } else {
          quoted = !quoted;
        }
      } else if (char === "," && !quoted) {
        cells.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    cells.push(current.trim());
    return cells;
  }

  function normalizeTableData(data, rows = 0, cols = 0) {
    const next = (data || []).map((row) => [...row]);
    const columnCount = Math.max(cols, tableColumnCount(next), 1);
    const rowCount = Math.max(rows, next.length, 1);
    while (next.length < rowCount) next.push([]);
    next.forEach((row, rowIndex) => {
      while (row.length < columnCount) row.push(rowIndex === 0 ? `Column ${row.length + 1}` : "");
      if (row.length > columnCount) row.length = columnCount;
    });
    return next;
  }

  function tableColumnCount(data) {
    return Math.max(1, ...(data || []).map((row) => row.length));
  }

  function serializeTableData(data) {
    return normalizeTableData(data).map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  }

  function escapeCsvCell(value) {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) || /^\s|\s$/.test(text)
      ? `"${text.replace(/"/g, "\"\"")}"`
      : text;
  }

  function parseCellAddress(address) {
    const match = String(address || "").trim().toUpperCase().match(/^(\$?)([A-Z]+)(\$?)([1-9]\d*)$/);
    if (!match) return null;
    let col = 0;
    for (const char of match[2]) col = col * 26 + (char.charCodeAt(0) - 64);
    return { row: Number(match[4]) - 1, col: col - 1 };
  }

  function formatTrackSizes(sizes) {
    return (sizes || []).map((size) => defaultRoundCoord(size)).join(",");
  }

  function isFiniteNumber(value) {
    return Number.isFinite(Number(value));
  }

  function defaultRoundCoord(value) {
    return Math.round(Number(value));
  }

  return {
    createBoardOperations,
    applyOperation,
    invert,
    affectedIds,
    primaryTarget,
  };
});
