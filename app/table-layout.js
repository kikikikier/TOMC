(function initTableLayoutModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableLayout = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableLayoutModule() {
  const DEFAULT_CONSTANTS = {
    compactTriggerRows: 8,
    compactTriggerCols: 6,
    compactMaxWidth: 860,
    compactMaxHeight: 520,
    naturalColWidth: 140,
    naturalRowHeight: 46,
    drawPreviewMaxCols: 12,
    drawPreviewMaxRows: 12,
    maxRows: 200,
    maxCols: 60,
  };

  function createTableLayout(options = {}) {
    const tableDataForNode = typeof options.tableDataForNode === "function"
      ? options.tableDataForNode
      : defaultTableDataForNode;
    const normalizeTableData = typeof options.normalizeTableData === "function"
      ? options.normalizeTableData
      : defaultNormalizeTableData;
    const serializeTableData = typeof options.serializeTableData === "function"
      ? options.serializeTableData
      : (data) => JSON.stringify(normalizeTableData(data));
    const tableColumnCount = typeof options.tableColumnCount === "function"
      ? options.tableColumnCount
      : defaultTableColumnCount;
    const tableViewMode = typeof options.tableViewMode === "function"
      ? options.tableViewMode
      : (node) => String(node?.mode || node?.view || "titled").toLowerCase() === "plain" ? "plain" : "titled";
    const tableDisplayMode = typeof options.tableDisplayMode === "function"
      ? options.tableDisplayMode
      : (node) => String(node?.tableDisplay || node?.overflow || "").toLowerCase() === "compact" ? "compact" : "full";
    const tableColumnWidths = typeof options.tableColumnWidths === "function"
      ? options.tableColumnWidths
      : (node, columns) => distributeTrackSizes(columns, Number(node?.width) || 0, 44);
    const tableRowHeights = typeof options.tableRowHeights === "function"
      ? options.tableRowHeights
      : (node, rows) => distributeTrackSizes(rows, Math.max(34, (Number(node?.height) || 0) - 33), 30);
    const tableGridHeight = typeof options.tableGridHeight === "function"
      ? options.tableGridHeight
      : (node) => Math.max(34, (Number(node?.height) || 0) - (tableViewMode(node) === "titled" ? 33 : 0));
    const compactTableViewportWidth = typeof options.compactTableViewportWidth === "function"
      ? options.compactTableViewportWidth
      : (node) => Math.max(180, Math.min(Number(node?.width) || DEFAULT_CONSTANTS.compactMaxWidth, DEFAULT_CONSTANTS.compactMaxWidth));
    const compactTableNodeHeight = typeof options.compactTableNodeHeight === "function"
      ? options.compactTableNodeHeight
      : (node) => Math.max(tableViewMode(node) === "titled" ? 150 : 120, Math.min(Number(node?.height) || DEFAULT_CONSTANTS.compactMaxHeight, DEFAULT_CONSTANTS.compactMaxHeight));
    const parseTrackSizes = typeof options.parseTrackSizes === "function"
      ? options.parseTrackSizes
      : (value, count, total, minSize) => {
        const raw = String(value || "").split(",").map((item) => Number(item.trim()));
        const fallback = distributeTrackSizes(count, total, minSize);
        if (!raw.some((item) => Number.isFinite(item) && item > 0)) return fallback;
        return Array.from({ length: Math.max(1, Number(count) || 1) }, (_item, index) => {
          const size = raw[index];
          return Number.isFinite(size) && size > 0 ? Math.max(minSize, roundCoord(size)) : fallback[index];
        });
      };
    const distributeTrackSizes = typeof options.distributeTrackSizes === "function"
      ? options.distributeTrackSizes
      : defaultDistributeTrackSizes;
    const formatTrackSizes = typeof options.formatTrackSizes === "function"
      ? options.formatTrackSizes
      : (sizes) => sizes.map((size) => roundCoord(size)).join(",");
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord;
    const constants = { ...DEFAULT_CONSTANTS, ...(options.constants || {}) };

    function planStructureUpdate(node, updater, options = {}) {
      if (!node || node.type !== "table" || typeof updater !== "function") return { changed: false, reason: "not-table" };
      const data = tableDataForNode(node);
      const previousData = data.map((row) => [...row]);
      const previousCols = tableColumnCount(data);
      const previousRows = data.length;
      const hadColWidths = Boolean(node.colWidths || node.columnWidths);
      const hadRowHeights = Boolean(node.rowHeights);
      const colWidths = tableColumnWidths(node, previousCols);
      const rowHeights = tableRowHeights(node, previousRows, tableViewMode(node));
      const mutation = updater(data, {
        previousCols,
        previousRows,
        colWidths: [...colWidths],
        rowHeights: [...rowHeights],
      }) || {};
      if (mutation.changed === false) return { changed: false, reason: mutation.reason || null };

      const normalized = normalizeTableData(data);
      const nextCols = tableColumnCount(normalized);
      const nextRows = normalized.length;
      const nextColWidths = resizeTrackSizes(Array.isArray(mutation.colWidths) ? mutation.colWidths : colWidths, nextCols, constants.naturalColWidth);
      const nextRowHeights = resizeTrackSizes(Array.isArray(mutation.rowHeights) ? mutation.rowHeights : rowHeights, nextRows, constants.naturalRowHeight);
      const forceColLayout = Boolean(options.forceLayout || options.forceColLayout || mutation.forceLayout || mutation.forceColLayout);
      const forceRowLayout = Boolean(options.forceLayout || options.forceRowLayout || mutation.forceLayout || mutation.forceRowLayout);
      const previousDisplay = tableDisplayMode(node);
      const autoCompactDisplay = previousDisplay !== "compact" && (nextRows > constants.compactTriggerRows || nextCols > constants.compactTriggerCols);
      const compactDisplay = previousDisplay === "compact" || autoCompactDisplay;
      const nextWidth = compactDisplay
        ? compactTableViewportWidth(node, nextColWidths)
        : (hadColWidths || forceColLayout)
          ? sumTrackSizes(nextColWidths)
          : hadRowHeights
            ? roundCoord(node.width)
            : undefined;
      const nextHeight = compactDisplay
        ? compactTableNodeHeight(node, tableViewMode(node), nextRowHeights)
        : (hadRowHeights || forceRowLayout)
          ? tableHeightForRows(node, nextRowHeights)
          : hadColWidths
            ? roundCoord(node.height)
            : undefined;
      const nextX = mutation.keepRightEdge && Number.isFinite(Number(nextWidth))
        ? roundCoord(Number(node.x) + roundCoord(node.width) - nextWidth)
        : undefined;
      const nextY = mutation.keepBottomEdge && Number.isFinite(Number(nextHeight))
        ? roundCoord(Number(node.y) + roundCoord(node.height) - nextHeight)
        : undefined;
      const dataChanged = serializeTableData(normalized) !== serializeTableData(previousData);
      const colLayoutChanged = formatTrackSizes(nextColWidths) !== formatTrackSizes(colWidths);
      const rowLayoutChanged = formatTrackSizes(nextRowHeights) !== formatTrackSizes(rowHeights);
      const positionChanged =
        (Number.isFinite(Number(nextX)) && roundCoord(nextX) !== roundCoord(node.x)) ||
        (Number.isFinite(Number(nextY)) && roundCoord(nextY) !== roundCoord(node.y));
      if (!dataChanged && !colLayoutChanged && !rowLayoutChanged && !positionChanged) return { changed: false, reason: null };

      return {
        changed: true,
        operation: {
          type: "table.structure.update",
          objectId: node.id,
          previous: {
            rows: previousRows,
            cols: previousCols,
            data: previousData,
            colWidths,
            rowHeights,
            width: roundCoord(node.width),
            height: roundCoord(node.height),
            x: roundCoord(node.x),
            y: roundCoord(node.y),
            tableDisplay: node.tableDisplay || null,
          },
          data: normalized,
          rows: normalized.length,
          cols: nextCols,
          colWidths: (hadColWidths || forceColLayout || compactDisplay) ? nextColWidths : undefined,
          rowHeights: (hadRowHeights || forceRowLayout || compactDisplay) ? nextRowHeights : undefined,
          width: nextWidth,
          height: nextHeight,
          x: nextX,
          y: nextY,
          tableDisplay: autoCompactDisplay ? "compact" : undefined,
        },
      };
    }

    function planDisplayUpdate(node, mode) {
      if (!node || node.type !== "table") return { changed: false, operations: [], status: "" };
      const nextDisplay = mode === "compact" ? "compact" : "full";
      const previousDisplay = tableDisplayMode(node);
      const data = tableDataForNode(node);
      const colWidths = tableColumnWidths(node, tableColumnCount(data));
      const rowHeights = tableRowHeights(node, data.length, tableViewMode(node));
      const previousLayout = {
        colWidths: parseTrackSizes(node.colWidths || node.columnWidths, tableColumnCount(data), Number(node.width) || 0, 44),
        rowHeights: parseTrackSizes(node.rowHeights, data.length, tableGridHeight(node), 30),
        width: node.width,
        height: node.height,
      };
      const nextLayout = nextDisplay === "compact"
        ? {
          colWidths,
          rowHeights,
          width: compactTableViewportWidth(node, colWidths),
          height: compactTableNodeHeight(node, tableViewMode(node), rowHeights),
        }
        : {
          colWidths,
          rowHeights,
          width: sumTrackSizes(colWidths),
          height: tableHeightForRows(node, rowHeights),
        };
      return {
        changed: previousDisplay !== nextDisplay,
        previousDisplay,
        nextDisplay,
        operations: [
          {
            type: "object.update",
            objectId: node.id,
            previous: { tableDisplay: node.tableDisplay || null },
            props: { tableDisplay: nextDisplay === "compact" ? "compact" : null },
          },
          {
            type: "table.layout.update",
            objectId: node.id,
            previous: previousLayout,
            ...nextLayout,
          },
        ],
        status: previousDisplay === nextDisplay
          ? `Table is ${nextDisplay}`
          : `Table display: ${nextDisplay === "compact" ? "compact scroll" : "full"}`,
      };
    }

    function tableResizePreviewLayout(node, width, height, baseLayout = {}) {
      const data = tableDataForNode(node);
      const columns = baseLayout.columns || tableColumnCount(data);
      const rows = baseLayout.rows || data.length;
      const titleHeight = tableViewMode(node) === "titled" ? 33 : 0;
      const colWidths = baseLayout.colWidths || tableColumnWidths(node, columns);
      const rowHeights = baseLayout.rowHeights || tableRowHeights(node, rows, tableViewMode(node));
      return {
        columns,
        rows,
        colWidths: scaleTrackSizes(colWidths, width, 44),
        rowHeights: scaleTrackSizes(rowHeights, Math.max(34, height - titleHeight), 30),
      };
    }

    function tableSizingFromRect(spec) {
      const width = Math.max(180, Number(spec?.width) || 560);
      const height = Math.max(120, Number(spec?.height) || 230);
      const cols = Math.max(2, Math.min(24, Math.round(width / constants.naturalColWidth)));
      const rows = Math.max(2, Math.min(80, Math.round((height - 33) / constants.naturalRowHeight)));
      return { rows, cols };
    }

    function tablePreviewStructureLabel(cols, rows) {
      return `${cols} x ${rows} cells`;
    }

    function initialTableLayout(spec, sizing = tableSizingFromRect(spec)) {
      const requestedWidth = Math.max(180, roundCoord(spec.width));
      const requestedHeight = Math.max(120, roundCoord(spec.height));
      const compact = shouldCreateCompactTable(requestedWidth, requestedHeight, sizing);
      if (!compact) {
        return {
          width: requestedWidth,
          height: requestedHeight,
          displayProp: "",
          colWidths: distributeTrackSizes(sizing.cols, requestedWidth, 44),
          rowHeights: distributeTrackSizes(sizing.rows, Math.max(34, requestedHeight - 33), 30),
        };
      }
      const width = Math.max(360, requestedWidth);
      const height = Math.max(220, requestedHeight);
      const naturalColWidth = Math.max(constants.naturalColWidth, Math.ceil(width / Math.max(1, sizing.cols)));
      const naturalRowHeight = Math.max(constants.naturalRowHeight, Math.ceil((height - 33) / Math.max(1, sizing.rows)));
      const colWidths = new Array(sizing.cols).fill(naturalColWidth);
      const rowHeights = new Array(sizing.rows).fill(naturalRowHeight);
      return {
        width: compactTableViewportWidth({ width }, colWidths),
        height: compactTableNodeHeight({ height }, "titled", rowHeights),
        displayProp: " tableDisplay=compact",
        colWidths,
        rowHeights,
      };
    }

    function shouldCreateCompactTable(width, height, sizing) {
      return (
        sizing.rows > constants.compactTriggerRows ||
        sizing.cols > constants.compactTriggerCols ||
        width > constants.compactMaxWidth ||
        height > constants.compactMaxHeight
      );
    }

    function resizeTrackSizes(sizes, count, appendedSize) {
      const next = sizes.slice(0, count).map((size) => Math.max(1, roundCoord(size)));
      while (next.length < count) next.push(appendedSize);
      return next;
    }

    function scaleTrackSizes(sizes, total, minSize) {
      const currentTotal = sumTrackSizes(sizes);
      const nextTotal = Math.max(sizes.length * minSize, Number(total) || currentTotal || sizes.length * minSize);
      if (!currentTotal) return distributeTrackSizes(sizes.length, nextTotal, minSize);
      const scaled = sizes.map((size) => Math.max(minSize, roundCoord((size / currentTotal) * nextTotal)));
      const drift = roundCoord(nextTotal - sumTrackSizes(scaled));
      scaled[scaled.length - 1] = Math.max(minSize, roundCoord(scaled[scaled.length - 1] + drift));
      return scaled;
    }

    function sumTrackSizes(sizes) {
      return roundCoord(sizes.reduce((sum, size) => sum + Number(size || 0), 0));
    }

    function tableHeightForRows(node, rowHeights) {
      const titleHeight = tableViewMode(node) === "titled" ? 33 : 0;
      return roundCoord(titleHeight + sumTrackSizes(rowHeights));
    }

    function tableAppendColumnWidth(widths, edge = "right") {
      const source = edge === "left" ? widths[0] : widths[widths.length - 1];
      return Math.max(44, roundCoord(source || constants.naturalColWidth));
    }

    function tableAppendRowHeight(heights, edge = "bottom") {
      const source = edge === "top" ? heights[0] : heights[heights.length - 1];
      return Math.max(30, roundCoord(source || constants.naturalRowHeight));
    }

    function canAddTableRows(data, count = 1) {
      return (data?.length || 0) + Math.max(1, Number(count) || 1) <= constants.maxRows;
    }

    function canAddTableColumns(data, count = 1) {
      return tableColumnCount(data) + Math.max(1, Number(count) || 1) <= constants.maxCols;
    }

    function tableLimit(kind = "rows") {
      const safeKind = kind === "columns" ? "columns" : "rows";
      const limit = safeKind === "columns" ? constants.maxCols : constants.maxRows;
      return { kind: safeKind, limit, message: `Table limit: ${limit} ${safeKind}` };
    }

    return {
      planStructureUpdate,
      planDisplayUpdate,
      tableResizePreviewLayout,
      tableSizingFromRect,
      tablePreviewStructureLabel,
      initialTableLayout,
      shouldCreateCompactTable,
      resizeTrackSizes,
      scaleTrackSizes,
      sumTrackSizes,
      tableHeightForRows,
      tableAppendColumnWidth,
      tableAppendRowHeight,
      canAddTableRows,
      canAddTableColumns,
      tableLimit,
      constants,
    };
  }

  function defaultTableDataForNode(node = {}) {
    const rows = String(node.content || "")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => line.split(",").map((cell) => cell.trim()));
    return rows.length ? rows : [[""]];
  }

  function defaultNormalizeTableData(data) {
    const rows = Array.isArray(data) ? data.map((row) => Array.isArray(row) ? [...row] : [String(row ?? "")]) : [[""]];
    const columns = defaultTableColumnCount(rows);
    rows.forEach((row) => {
      while (row.length < columns) row.push("");
    });
    return rows;
  }

  function defaultTableColumnCount(data) {
    const rows = Array.isArray(data) ? data : [];
    return Math.max(1, ...rows.map((row) => Array.isArray(row) ? row.length : 0));
  }

  function defaultDistributeTrackSizes(count, total, minSize) {
    const safeCount = Math.max(1, Number(count) || 1);
    const safeTotal = Math.max(safeCount * minSize, Number(total) || safeCount * minSize);
    const base = defaultRoundCoord(safeTotal / safeCount);
    const sizes = new Array(safeCount).fill(base);
    sizes[sizes.length - 1] = defaultRoundCoord(safeTotal - base * (safeCount - 1));
    return sizes;
  }

  function defaultRoundCoord(value) {
    return Math.round(Number(value) || 0);
  }

  return { createTableLayout };
});
