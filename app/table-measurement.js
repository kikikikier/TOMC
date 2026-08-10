(function initTableMeasurementModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableMeasurement = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableMeasurementModule() {
  function createTableMeasurement(options = {}) {
    const tableDataForNode = typeof options.tableDataForNode === "function" ? options.tableDataForNode : () => [[]];
    const tableColumnCount = typeof options.tableColumnCount === "function"
      ? options.tableColumnCount
      : (data) => Math.max(0, ...(data || []).map((row) => row.length));
    const tableColumnWidths = typeof options.tableColumnWidths === "function" ? options.tableColumnWidths : () => [];
    const tableRowHeights = typeof options.tableRowHeights === "function" ? options.tableRowHeights : () => [];
    const tableViewMode = typeof options.tableViewMode === "function" ? options.tableViewMode : () => "plain";
    const roundFloat = typeof options.roundFloat === "function" ? options.roundFloat : defaultRoundFloat;

    function cellBounds(table, rowIndex, colIndex) {
      const data = tableDataForNode(table);
      const colWidths = tableColumnWidths(table, tableColumnCount(data));
      const rowHeights = tableRowHeights(table, data.length);
      const width = Math.max(1, Number(colWidths[colIndex]) || 1);
      const height = Math.max(1, Number(rowHeights[rowIndex]) || 1);
      const titleHeight = tableViewMode(table) === "titled" ? 33 : 0;
      const x = Number(table?.x || 0) + sumTrackSizes(colWidths, colIndex);
      const y = Number(table?.y || 0) + titleHeight + sumTrackSizes(rowHeights, rowIndex);
      return { x, y, width, height };
    }

    function visibleCellBounds(input = {}) {
      const fallback = cellBounds(input.table, input.rowIndex, input.colIndex);
      const cellElement = input.cellElement;
      if (!cellElement) return fallback;
      const cellRect = cellElement.getBoundingClientRect?.();
      const gridRect = (input.gridElement || cellElement.closest?.(".table-grid"))?.getBoundingClientRect?.();
      const visibleRect = gridRect ? intersectClientRects(cellRect, gridRect) : normalizeClientRect(cellRect);
      if (!visibleRect || visibleRect.width < 1 || visibleRect.height < 1) return null;
      return clientRectToWorldRect(visibleRect, input);
    }

    function intersectClientRects(a, b) {
      const first = normalizeClientRect(a);
      const second = normalizeClientRect(b);
      if (!first || !second) return null;
      const left = Math.max(first.left, second.left);
      const top = Math.max(first.top, second.top);
      const right = Math.min(first.right, second.right);
      const bottom = Math.min(first.bottom, second.bottom);
      if (right <= left || bottom <= top) return null;
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    }

    function clientRectToWorldRect(rect, input = {}) {
      const normalized = normalizeClientRect(rect);
      const viewportRect = normalizeClientRect(input.viewportRect);
      const view = input.view || {};
      const scale = Math.max(0.0001, Number(view.scale) || 1);
      return {
        x: roundFloat((normalized.left - (viewportRect?.left || 0) - Number(view.x || 0)) / scale, 3),
        y: roundFloat((normalized.top - (viewportRect?.top || 0) - Number(view.y || 0)) / scale, 3),
        width: Math.max(1, roundFloat(normalized.width / scale, 3)),
        height: Math.max(1, roundFloat(normalized.height / scale, 3)),
      };
    }

    function isElementVisibleInsideTableGrid(element) {
      if (!element) return false;
      const grid = element.closest?.(".table-grid");
      if (!grid) return true;
      const visible = intersectClientRects(element.getBoundingClientRect?.(), grid.getBoundingClientRect?.());
      return Boolean(visible && visible.width >= 1 && visible.height >= 1);
    }

    function wheelScrollDecision(input = {}) {
      if (input.ctrlKey || input.metaKey) return "viewport";
      const scrollWidth = Number(input.scrollWidth) || 0;
      const clientWidth = Number(input.clientWidth) || 0;
      const scrollHeight = Number(input.scrollHeight) || 0;
      const clientHeight = Number(input.clientHeight) || 0;
      const canScrollX = scrollWidth > clientWidth + 1;
      const canScrollY = scrollHeight > clientHeight + 1;
      if (!canScrollX && !canScrollY) return "viewport";
      return "table-scroll";
    }

    function scrollDelta(input = {}) {
      const deltaX = Number(input.deltaX) || 0;
      const deltaY = Number(input.deltaY) || 0;
      const horizontalShiftScroll = Boolean(input.shiftKey) && Math.abs(deltaX) < 0.5;
      return {
        left: horizontalShiftScroll ? deltaY : deltaX,
        top: horizontalShiftScroll ? 0 : deltaY,
      };
    }

    return {
      cellBounds,
      visibleCellBounds,
      intersectClientRects,
      clientRectToWorldRect,
      isElementVisibleInsideTableGrid,
      wheelScrollDecision,
      scrollDelta,
    };
  }

  function sumTrackSizes(values, endIndex) {
    return values.slice(0, Math.max(0, Number(endIndex) || 0)).reduce((sum, size) => sum + (Number(size) || 0), 0);
  }

  function normalizeClientRect(rect) {
    if (!rect) return null;
    const left = Number(rect.left);
    const top = Number(rect.top);
    const width = Number.isFinite(Number(rect.width))
      ? Number(rect.width)
      : Number(rect.right) - left;
    const height = Number.isFinite(Number(rect.height))
      ? Number(rect.height)
      : Number(rect.bottom) - top;
    const right = Number.isFinite(Number(rect.right)) ? Number(rect.right) : left + width;
    const bottom = Number.isFinite(Number(rect.bottom)) ? Number(rect.bottom) : top + height;
    if (![left, top, right, bottom, width, height].every(Number.isFinite)) return null;
    return { left, top, right, bottom, width, height };
  }

  function defaultRoundFloat(value, places = 3) {
    const factor = 10 ** places;
    return Math.round((Number(value) || 0) * factor) / factor;
  }

  return {
    createTableMeasurement,
  };
});
