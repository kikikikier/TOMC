(function initLatexDrawStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCLatexDrawState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createLatexDrawStateModule() {
  const DEFAULT_MIN_POINT_DISTANCE = 1.5;
  const DEFAULT_COMMIT_DELAY_MS = 1100;

  function normalizePoint(point) {
    if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) return null;
    return { x: Number(point.x), y: Number(point.y) };
  }

  function clonePoint(point) {
    return point ? { x: point.x, y: point.y } : null;
  }

  function cloneStroke(stroke) {
    return Array.isArray(stroke) ? stroke.map(clonePoint).filter(Boolean) : [];
  }

  function cloneStrokes(strokes) {
    return Array.isArray(strokes) ? strokes.map(cloneStroke).filter((stroke) => stroke.length) : [];
  }

  function distance(a, b) {
    if (!a || !b) return Infinity;
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function normalizedDelay(value, fallback) {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric >= 0 ? numeric : fallback;
  }

  function createLatexDrawState(options = {}) {
    const minPointDistance = normalizedDelay(options.minPointDistance, DEFAULT_MIN_POINT_DISTANCE);
    const commitDelayMs = normalizedDelay(options.commitDelayMs, DEFAULT_COMMIT_DELAY_MS);
    const setTimer = typeof options.setTimeout === "function" ? options.setTimeout : (callback, delay) => setTimeout(callback, delay);
    const clearTimer = typeof options.clearTimeout === "function" ? options.clearTimeout : (timer) => clearTimeout(timer);
    const panel = {
      strokes: [],
      current: null,
      bound: false,
    };
    let board = null;

    function panelBindingNeeded() {
      return !panel.bound;
    }

    function markPanelBound() {
      panel.bound = true;
      return panelSnapshot();
    }

    function startPanelStroke(point) {
      const next = normalizePoint(point);
      if (!next) return panelSnapshot();
      panel.current = [next];
      return panelSnapshot();
    }

    function movePanelStroke(point) {
      const next = normalizePoint(point);
      if (!next || !panel.current) return { changed: false, ...panelSnapshot() };
      const previous = panel.current[panel.current.length - 1];
      if (previous && distance(previous, next) < minPointDistance) return { changed: false, ...panelSnapshot() };
      panel.current.push(next);
      return { changed: true, ...panelSnapshot() };
    }

    function endPanelStroke() {
      if (panel.current?.length) panel.strokes.push(panel.current);
      panel.current = null;
      return panelSnapshot();
    }

    function resetPanel() {
      panel.strokes = [];
      panel.current = null;
      return panelSnapshot();
    }

    function panelStrokes(input = {}) {
      const includeCurrent = input.includeCurrent !== false;
      return cloneStrokes([...(panel.strokes || []), includeCurrent ? panel.current || [] : []]);
    }

    function panelSnapshot() {
      return {
        bound: panel.bound,
        strokeCount: panel.strokes.length,
        pointCount: strokeMetrics(panelStrokes()).pointCount,
        current: cloneStroke(panel.current || []),
      };
    }

    function ensureBoardSession(point, targetNodeId = "") {
      const next = normalizePoint(point);
      if (!next) return null;
      if (!board) {
        board = {
          strokes: [],
          current: [],
          targetNodeId: String(targetNodeId || ""),
          anchor: clonePoint(next),
          commitTimer: null,
        };
      }
      return board;
    }

    function startBoardStroke(input = {}) {
      cancelBoardCommit();
      const session = ensureBoardSession(input.point, input.targetNodeId);
      if (!session) return { started: false, session: boardSnapshot() };
      const point = normalizePoint(input.point);
      session.current = point ? [point] : [];
      if (!session.anchor && point) session.anchor = clonePoint(point);
      return { started: true, session: boardSnapshot() };
    }

    function moveBoardStroke(point) {
      const next = normalizePoint(point);
      if (!next || !board?.current) return { changed: false, session: boardSnapshot() };
      const previous = board.current[board.current.length - 1];
      if (previous && distance(previous, next) < minPointDistance) return { changed: false, session: boardSnapshot() };
      board.current.push(next);
      return { changed: true, session: boardSnapshot() };
    }

    function endBoardStroke(point) {
      if (!board) return { ended: false, session: null };
      const next = normalizePoint(point);
      if (board.current?.length) {
        if (next) board.current.push(next);
        board.strokes.push(board.current);
      }
      board.current = null;
      return { ended: true, session: boardSnapshot() };
    }

    function boardStrokes(input = {}) {
      if (!board) return [];
      const includeCurrent = input.includeCurrent !== false;
      return cloneStrokes([...(board.strokes || []), includeCurrent ? board.current || [] : []]);
    }

    function scheduleBoardCommit(callback) {
      if (!board) return { scheduled: false, timerId: null, delayMs: commitDelayMs };
      cancelBoardCommit();
      board.commitTimer = setTimer(() => {
        if (board) board.commitTimer = null;
        if (typeof callback === "function") callback();
      }, commitDelayMs);
      return { scheduled: true, timerId: board.commitTimer, delayMs: commitDelayMs };
    }

    function cancelBoardCommit() {
      if (!board?.commitTimer) return false;
      const activeTimer = board.commitTimer;
      board.commitTimer = null;
      clearTimer(activeTimer);
      return true;
    }

    function consumeBoardDraw() {
      if (!board) return null;
      cancelBoardCommit();
      const consumed = {
        strokes: cloneStrokes(board.strokes),
        current: cloneStroke(board.current || []),
        targetNodeId: board.targetNodeId || "",
        anchor: clonePoint(board.anchor),
      };
      board = null;
      return consumed;
    }

    function cancelBoardDraw() {
      const hadBoard = Boolean(board);
      cancelBoardCommit();
      board = null;
      return hadBoard;
    }

    function boardSnapshot() {
      if (!board) return null;
      return {
        active: true,
        strokeCount: board.strokes.length,
        pointCount: strokeMetrics(boardStrokes()).pointCount,
        hasCurrent: Boolean(board.current?.length),
        hasCommitTimer: Boolean(board.commitTimer),
        targetNodeId: board.targetNodeId || "",
        anchor: clonePoint(board.anchor),
        strokes: boardStrokes(),
      };
    }

    function snapshot() {
      return {
        minPointDistance,
        commitDelayMs,
        panel: panelSnapshot(),
        board: boardSnapshot() || { active: false, hasCommitTimer: false, strokeCount: 0, pointCount: 0 },
      };
    }

    return {
      panelBindingNeeded,
      markPanelBound,
      startPanelStroke,
      movePanelStroke,
      endPanelStroke,
      resetPanel,
      panelStrokes,
      startBoardStroke,
      moveBoardStroke,
      endBoardStroke,
      boardStrokes,
      scheduleBoardCommit,
      cancelBoardCommit,
      consumeBoardDraw,
      cancelBoardDraw,
      strokeMetrics,
      snapshot,
    };
  }

  function strokeMetrics(strokes = []) {
    return {
      strokeCount: Array.isArray(strokes) ? strokes.filter((stroke) => Array.isArray(stroke) && stroke.length).length : 0,
      pointCount: Array.isArray(strokes)
        ? strokes.reduce((total, stroke) => total + (Array.isArray(stroke) ? stroke.length : 0), 0)
        : 0,
    };
  }

  function pointsTotalDistance(points = []) {
    if (!Array.isArray(points) || points.length < 2) return 0;
    return points.slice(1).reduce((total, point, index) => total + distance(points[index], point), 0);
  }

  return { createLatexDrawState, strokeMetrics, pointsTotalDistance };
});
