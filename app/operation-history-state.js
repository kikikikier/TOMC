(function initOperationHistoryStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCOperationHistoryState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createOperationHistoryStateModule() {
  function createOperationHistoryState(options = {}) {
    const maxUndo = Math.max(1, Number(options.maxUndo) || 100);
    const maxLog = Math.max(1, Number(options.maxLog) || 200);
    const undoStack = [];
    const redoStack = [];
    const operationLog = [];

    function normalizeEntry(op, inverse) {
      if (!op || !inverse) return null;
      return { op, inverse };
    }

    function recordUndo(op, inverse) {
      const entry = normalizeEntry(op, inverse);
      if (!entry) return false;
      undoStack.push(entry);
      while (undoStack.length > maxUndo) undoStack.shift();
      redoStack.length = 0;
      return true;
    }

    function undo() {
      if (!undoStack.length) return null;
      const entry = undoStack.pop();
      redoStack.push(entry);
      return entry;
    }

    function redo() {
      if (!redoStack.length) return null;
      const entry = redoStack.pop();
      undoStack.push(entry);
      while (undoStack.length > maxUndo) undoStack.shift();
      return entry;
    }

    function latestUndoTimestamp() {
      return Number(undoStack[undoStack.length - 1]?.op?.timestamp) || 0;
    }

    function latestRedoTimestamp() {
      return Number(redoStack[redoStack.length - 1]?.op?.timestamp) || 0;
    }

    function recordLog(op) {
      if (!op) return false;
      operationLog.push(op);
      while (operationLog.length > maxLog) operationLog.shift();
      return true;
    }

    function logEntries() {
      return [...operationLog];
    }

    function findLogEntry(opId) {
      return operationLog.find((item) => item?.id === opId) || null;
    }

    function clearLog() {
      operationLog.length = 0;
    }

    function clearUndoRedo() {
      undoStack.length = 0;
      redoStack.length = 0;
    }

    function undoStackSnapshot() {
      return [...undoStack];
    }

    function redoStackSnapshot() {
      return [...redoStack];
    }

    return {
      recordUndo,
      undo,
      redo,
      latestUndoTimestamp,
      latestRedoTimestamp,
      recordLog,
      logEntries,
      findLogEntry,
      clearLog,
      clearUndoRedo,
      undoStack: undoStackSnapshot,
      redoStack: redoStackSnapshot,
    };
  }

  return { createOperationHistoryState };
});
