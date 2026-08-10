(function initTableRendererModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableRenderer = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableRendererModule() {
  const DEFAULT_CONSTANTS = {
    compactMaxVisibleRows: 8,
    compactMaxVisibleCols: 6,
    compactMaxWidth: 860,
    compactMaxHeight: 520,
  };

  function createTableRenderer(options = {}) {
    const tableDataForNode = typeof options.tableDataForNode === "function"
      ? options.tableDataForNode
      : defaultTableDataForNode;
    const tableColumnCount = typeof options.tableColumnCount === "function"
      ? options.tableColumnCount
      : defaultTableColumnCount;
    const cellAddress = typeof options.cellAddress === "function" ? options.cellAddress : defaultCellAddress;
    const evaluateCellDisplay = typeof options.evaluateCellDisplay === "function"
      ? options.evaluateCellDisplay
      : (_tableId, _rowIndex, _colIndex, rawValue) => ({ display: String(rawValue ?? ""), error: "" });
    const isFormulaCell = typeof options.isFormulaCell === "function"
      ? options.isFormulaCell
      : (value) => String(value || "").trim().startsWith("=");
    const displayMarkdownToHtml = typeof options.displayMarkdownToHtml === "function"
      ? options.displayMarkdownToHtml
      : escapeHtml;
    const escapeHtmlValue = typeof options.escapeHtml === "function" ? options.escapeHtml : escapeHtml;
    const escapeAttrValue = typeof options.escapeAttr === "function" ? options.escapeAttr : escapeAttr;
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord;
    const constants = { ...DEFAULT_CONSTANTS, ...(options.constants || {}) };

    function renderTableHtml(node) {
      const data = tableDataForNode(node);
      const columns = tableColumnCount(data);
      const view = tableViewMode(node);
      const display = tableDisplayMode(node);
      const colWidths = tableColumnWidths(node, columns);
      const rowHeights = tableRowHeights(node, data.length, view);
      const compactIndicator = display === "compact" ? tableScrollIndicatorHtml(node, data, colWidths, rowHeights, view) : "";
      const columnLabels = view === "titled" ? tableColumnLabelsHtml(colWidths) : "";
      const cells = data
        .map((row, rowIndex) =>
          row
            .map((cell, colIndex) => tableCellHtml(node, cell, rowIndex, colIndex, view))
            .join(""),
        )
        .join("");
      const title = view === "titled" ? `<div class="table-title"><span class="table-title-id" title="Double-click to rename table">#${escapeHtmlValue(node.id)}</span>${compactIndicator}</div>` : "";
      const dragTab = view === "plain" ? `<button class="table-drag-tab" type="button" title="Drag table" aria-label="Drag table"></button>` : "";
      return `
    ${title}
    ${dragTab}
    ${view === "plain" ? compactIndicator : ""}
    ${columnLabels}
    <div class="table-grid" style="grid-template-columns: ${gridTemplatePx(colWidths)}; grid-template-rows: ${gridTemplatePx(rowHeights)};" data-col-widths="${escapeAttrValue(formatTrackSizes(colWidths))}" data-row-heights="${escapeAttrValue(formatTrackSizes(rowHeights))}">${cells}${tableTrackHandles("col", colWidths)}${tableTrackHandles("row", rowHeights)}</div>
    ${tableEdgeControls(display)}
  `;
    }

    function tableColumnLabelsHtml(colWidths) {
      const labels = (Array.isArray(colWidths) ? colWidths : [])
        .map((_width, index) => {
          const label = defaultColumnName(index);
          return `<span class="table-column-label" data-col-label="${escapeAttrValue(label)}">${escapeHtmlValue(label)}</span>`;
        })
        .join("");
      return `<div class="table-column-label-row" style="grid-template-columns: ${gridTemplatePx(colWidths)};">${labels}</div>`;
    }

    function tableCellHtml(node, cell, rowIndex, colIndex, view) {
      const address = cellAddress(rowIndex, colIndex);
      const result = evaluateCellDisplay(node.id, rowIndex, colIndex, cell);
      const header = view === "titled" && rowIndex === 0 ? " header" : "";
      const formula = isFormulaCell(cell) ? " formula" : "";
      const error = result.error ? " formula-error" : "";
      const title = result.error
        ? `${node.id}!${address}: ${result.error}`
        : `${node.id}!${address}${isFormulaCell(cell) ? ` = ${cell}` : ""}`;
      return `<div class="table-cell${header}${formula}${error}" data-row="${rowIndex}" data-col="${colIndex}" data-address="${escapeAttrValue(address)}" data-raw="${escapeAttrValue(cell)}" title="${escapeAttrValue(title)}" spellcheck="false"><div class="table-cell-content">${displayMarkdownToHtml(result.display)}</div><span class="table-fill-handle" title="Fill cells" aria-hidden="true"></span></div>`;
    }

    function tableScrollIndicatorHtml(node, data, colWidths, rowHeights, view = tableViewMode(node)) {
      const totalRows = Math.max(1, data.length);
      const totalCols = Math.max(1, tableColumnCount(data));
      const visibleRows = visibleTrackCount(rowHeights, compactTableViewportHeight(node, view, rowHeights));
      const visibleCols = visibleTrackCount(colWidths, compactTableViewportWidth(node, colWidths));
      const rowText = totalRows > visibleRows ? `${visibleRows}/${totalRows} rows` : `${totalRows} rows`;
      const colText = totalCols > visibleCols ? `${visibleCols}/${totalCols} cols` : "";
      const text = [rowText, colText].filter(Boolean).join(" / ");
      const title = [
        totalRows > visibleRows ? `${visibleRows} visible rows of ${totalRows} total rows` : `${totalRows} total rows`,
        totalCols > visibleCols ? `${visibleCols} visible columns of ${totalCols} total columns` : "",
      ]
        .filter(Boolean)
        .join(", ") || "table size";
      const floating = view === "plain" ? " table-scroll-indicator-floating" : "";
      return `<span class="table-scroll-indicator${floating}" title="${escapeAttrValue(title)}">${escapeHtmlValue(text)}</span>`;
    }

    function visibleTrackCount(sizes, viewportSize) {
      const viewport = Math.max(1, Number(viewportSize) || 1);
      let used = 0;
      let count = 0;
      for (const size of sizes) {
        if (used >= viewport - 1) break;
        used += Math.max(1, Number(size) || 1);
        count += 1;
      }
      return Math.max(1, Math.min(sizes.length || 1, count));
    }

    function tableViewMode(node) {
      return String(node?.mode || node?.view || "titled").toLowerCase() === "plain" ? "plain" : "titled";
    }

    function tableDisplayMode(node) {
      return String(node?.tableDisplay || node?.overflow || "").toLowerCase() === "compact" ? "compact" : "full";
    }

    function tableColumnWidths(node, columns) {
      return parseTrackSizes(node?.colWidths || node?.columnWidths, columns, Number(node?.width) || 0, 44);
    }

    function tableRowHeights(node, rows, view = tableViewMode(node)) {
      return parseTrackSizes(node?.rowHeights, rows, tableGridHeight(node, view), 30);
    }

    function tableGridHeight(node, view = tableViewMode(node)) {
      const titleHeight = view === "titled" ? 33 : 0;
      const columnLabelHeight = view === "titled" ? 24 : 0;
      return Math.max(34, (Number(node?.height) || 0) - titleHeight - columnLabelHeight);
    }

    function compactVisibleTrackSize(sizes, maxTracks, maxSize) {
      const tracks = (Array.isArray(sizes) ? sizes : [])
        .map((size) => Math.max(1, Number(size) || 1))
        .filter((size) => Number.isFinite(size) && size > 0);
      if (!tracks.length) return maxSize;
      const visible = tracks.slice(0, Math.max(1, Math.min(maxTracks, tracks.length)));
      return Math.max(1, roundCoord(Math.min(sumTrackSizes(visible), maxSize)));
    }

    function compactTableViewportWidth(node, colWidths = null) {
      const trackLimit = compactVisibleTrackSize(colWidths, constants.compactMaxVisibleCols, constants.compactMaxWidth);
      const requested = Number(node?.width) || trackLimit;
      return Math.max(180, roundCoord(Math.min(requested, trackLimit, constants.compactMaxWidth)));
    }

    function compactTableViewportHeight(node, view = tableViewMode(node), rowHeights = null) {
      const minHeight = view === "titled" ? 150 : 120;
      const titleHeight = view === "titled" ? 33 : 0;
      const columnLabelHeight = view === "titled" ? 24 : 0;
      const chromeHeight = titleHeight + columnLabelHeight;
      const maxGridHeight = Math.max(34, constants.compactMaxHeight - chromeHeight);
      const trackLimit = compactVisibleTrackSize(rowHeights, constants.compactMaxVisibleRows, maxGridHeight);
      const requested = Math.max(34, (Number(node?.height) || chromeHeight + trackLimit) - chromeHeight);
      return Math.max(34, Math.max(minHeight - chromeHeight, roundCoord(Math.min(requested, trackLimit, maxGridHeight))));
    }

    function compactTableNodeHeight(node, view = tableViewMode(node), rowHeights = null) {
      const minHeight = view === "titled" ? 150 : 120;
      const titleHeight = view === "titled" ? 33 : 0;
      const columnLabelHeight = view === "titled" ? 24 : 0;
      return Math.max(minHeight, roundCoord(titleHeight + columnLabelHeight + compactTableViewportHeight(node, view, rowHeights)));
    }

    function parseTrackSizes(value, count, total, minSize) {
      const fallback = distributeTrackSizes(count, total, minSize);
      const raw = String(value || "")
        .split(",")
        .map((item) => Number(item.trim()));
      if (!raw.some((item) => Number.isFinite(item) && item > 0)) return fallback;
      return Array.from({ length: count }, (_item, index) => {
        const size = raw[index];
        return Number.isFinite(size) && size > 0 ? Math.max(minSize, roundCoord(size)) : fallback[index];
      });
    }

    function distributeTrackSizes(count, total, minSize) {
      const safeCount = Math.max(1, Number(count) || 1);
      const safeTotal = Math.max(safeCount * minSize, Number(total) || safeCount * minSize);
      const base = roundCoord(safeTotal / safeCount);
      const sizes = new Array(safeCount).fill(base);
      sizes[sizes.length - 1] = roundCoord(safeTotal - base * (safeCount - 1));
      return sizes;
    }

    function gridTemplatePx(sizes) {
      return sizes.map((size) => `${Math.max(1, roundCoord(size))}px`).join(" ");
    }

    function formatTrackSizes(sizes) {
      return sizes.map((size) => roundCoord(size)).join(",");
    }

    function tableTrackHandles(axis, sizes) {
      let position = 0;
      return sizes
        .slice(0, -1)
        .map((size, index) => {
          position += size;
          const style = axis === "col" ? `left:${roundCoord(position)}px` : `top:${roundCoord(position)}px`;
          const label = axis === "col" ? "Resize table column" : "Resize table row";
          return `<span class="table-track-handle ${axis}" data-axis="${axis}" data-index="${index}" style="${style}" title="${label}" aria-label="${label}"></span>`;
        })
        .join("");
    }

    function tableEdgeControls(display = "full") {
      const toggleLabel = display === "compact" ? "Full" : "Scroll";
      const toggleTitle = display === "compact" ? "Show full table" : "Use compact scroll";
      return `
    <button class="table-edge-tab table-edge-tab-col table-edge-tab-right" type="button" data-table-edge-axis="col" data-table-edge="right" title="Add column right. Hold Alt to remove." aria-label="Add column right. Hold Alt to remove."></button>
    <button class="table-edge-tab table-edge-tab-row table-edge-tab-bottom" type="button" data-table-edge-axis="row" data-table-edge="bottom" title="Add row below. Hold Alt to remove." aria-label="Add row below. Hold Alt to remove."></button>
    <button class="table-display-toggle" type="button" title="${escapeAttrValue(toggleTitle)}" aria-label="${escapeAttrValue(toggleTitle)}">${escapeHtmlValue(toggleLabel)}</button>
  `;
    }

    function sumTrackSizes(sizes) {
      return roundCoord(sizes.reduce((sum, size) => sum + Number(size || 0), 0));
    }

    return {
      renderTableHtml,
      tableScrollIndicatorHtml,
      visibleTrackCount,
      tableViewMode,
      tableDisplayMode,
      tableColumnWidths,
      tableRowHeights,
      tableGridHeight,
      compactVisibleTrackSize,
      compactTableViewportWidth,
      compactTableViewportHeight,
      compactTableNodeHeight,
      parseTrackSizes,
      distributeTrackSizes,
      gridTemplatePx,
      formatTrackSizes,
      tableTrackHandles,
      tableColumnLabelsHtml,
      tableEdgeControls,
      constants,
    };
  }

  function defaultTableDataForNode(node = {}) {
    const text = String(node.content || "");
    const rows = text
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => line.split(",").map((cell) => cell.trim()));
    return rows.length ? rows : [[""]];
  }

  function defaultTableColumnCount(data) {
    return Math.max(1, ...(Array.isArray(data) ? data : []).map((row) => Array.isArray(row) ? row.length : 0));
  }

  function defaultCellAddress(rowIndex, colIndex) {
    return `${defaultColumnName(colIndex)}${Number(rowIndex) + 1}`;
  }

  function defaultColumnName(index) {
    let n = Number(index) + 1;
    let name = "";
    while (n > 0) {
      const mod = (n - 1) % 26;
      name = String.fromCharCode(65 + mod) + name;
      n = Math.floor((n - mod) / 26);
    }
    return name;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/"/g, "&quot;");
  }

  function defaultRoundCoord(value) {
    return Math.round(Number(value) || 0);
  }

  return { createTableRenderer };
});
