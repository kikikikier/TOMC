(function initTableDwellModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableDwell = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableDwellModule() {
  const DEFAULT_PENDING_CLASS = "table-cell-dwell-pending";
  const DEFAULT_DELAY_MS = 650;
  const FALLBACK_POINTER_OFFSET = 4;

  function finiteNumber(value) {
    return Number.isFinite(Number(value));
  }

  function pointerCoordinate(value, fallback) {
    return Number.isFinite(Number(value)) ? Number(value) : fallback;
  }

  function createTableDwell(options = {}) {
    const delayMs = Number.isFinite(Number(options.delayMs)) ? Number(options.delayMs) : DEFAULT_DELAY_MS;
    const pendingClass = String(options.pendingClass || DEFAULT_PENDING_CLASS);
    let activeCandidate = null;

    function startCandidate(input = {}) {
      const tableId = String(input.tableId || "").trim();
      const cell = input.cell;
      const event = input.event || {};
      if (!tableId || !cell || cell.isContentEditable) return null;
      if (Number.isFinite(Number(event.button)) && Number(event.button) !== 0) return null;

      const row = Number(cell.dataset?.row);
      const col = Number(cell.dataset?.col);
      if (!finiteNumber(row) || !finiteNumber(col)) return null;

      const rect = typeof cell.getBoundingClientRect === "function"
        ? cell.getBoundingClientRect()
        : { left: 0, top: 0 };
      return {
        tableId,
        cell,
        row,
        col,
        clientX: pointerCoordinate(event.clientX, Number(rect.left || 0) + FALLBACK_POINTER_OFFSET),
        clientY: pointerCoordinate(event.clientY, Number(rect.top || 0) + FALLBACK_POINTER_OFFSET),
        delayMs,
        pendingClass,
        timer: null,
      };
    }

    function updateCandidatePointer(candidate, cell, event = {}) {
      if (!candidate || candidate.cell !== cell) return candidate;
      if (!Number.isFinite(Number(event.clientX)) || !Number.isFinite(Number(event.clientY))) return candidate;
      return {
        ...candidate,
        clientX: Number(event.clientX),
        clientY: Number(event.clientY),
      };
    }

    function setActiveCandidate(candidate) {
      if (!candidate) return { ok: false, reason: "invalid-candidate", activeCandidate: readActiveCandidate() };
      activeCandidate = { ...candidate };
      return { ok: true, activeCandidate: readActiveCandidate() };
    }

    function readActiveCandidate() {
      return activeCandidate ? { ...activeCandidate } : null;
    }

    function clearActiveCandidate() {
      const previousCandidate = readActiveCandidate();
      activeCandidate = null;
      return { cleared: Boolean(previousCandidate), previousCandidate };
    }

    function updateActiveCandidatePointer(cell, event = {}) {
      const previousCandidate = activeCandidate;
      activeCandidate = updateCandidatePointer(activeCandidate, cell, event);
      return { updated: activeCandidate !== previousCandidate, activeCandidate: readActiveCandidate() };
    }

    function isActiveCandidateCell(cell) {
      return Boolean(cell && activeCandidate?.cell === cell);
    }

    function candidateStillValid(candidate, facts = {}) {
      if (!candidate?.cell?.isConnected || candidate.cell.isContentEditable) return false;
      if (facts.activeEditCell) return false;
      if (facts.selection?.tableId !== candidate.tableId) return false;
      const selected = Array.isArray(facts.selectionCellKeys) ? facts.selectionCellKeys : [];
      if (selected.length !== 1 || selected[0] !== facts.cellKey) return false;
      return facts.hoveredCell === candidate.cell;
    }

    return {
      startCandidate,
      updateCandidatePointer,
      setActiveCandidate,
      readActiveCandidate,
      clearActiveCandidate,
      updateActiveCandidatePointer,
      isActiveCandidateCell,
      candidateStillValid,
    };
  }

  return {
    createTableDwell,
  };
});
