(function initSourceHistoryStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCSourceHistoryState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createSourceHistoryStateModule() {
  function normalizeSource(source) {
    return typeof source === "string" ? source : "";
  }

  function createSourceHistoryState(options = {}) {
    const maxEntries = Math.max(1, Number(options.maxEntries) || 100);
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const past = [];
    const future = [];
    const pastMeta = [];
    const futureMeta = [];
    let batchDepth = 0;
    let suppressed = false;

    function pushBounded(stack, metaStack, source) {
      stack.push(normalizeSource(source));
      metaStack.push(Number(now()) || 0);
      while (stack.length > maxEntries) {
        stack.shift();
        metaStack.shift();
      }
    }

    function record(source) {
      if (suppressed || batchDepth > 0) return false;
      const nextSource = normalizeSource(source);
      if (past[past.length - 1] === nextSource) return false;
      pushBounded(past, pastMeta, nextSource);
      future.length = 0;
      futureMeta.length = 0;
      return true;
    }

    function beginBatch(source) {
      if (batchDepth === 0) record(source);
      batchDepth += 1;
      return batchDepth;
    }

    function endBatch(currentSource) {
      batchDepth = Math.max(0, batchDepth - 1);
      if (batchDepth === 0 && past[past.length - 1] === normalizeSource(currentSource)) {
        past.pop();
        pastMeta.pop();
      }
      return batchDepth;
    }

    function shouldUseOperation(latestSourceAt, sourceAvailable, sourceValue, currentSource, latestOperationAt) {
      const operationAt = Number(latestOperationAt) || 0;
      const sourceShouldWin = sourceAvailable
        && latestSourceAt > operationAt
        && sourceValue !== normalizeSource(currentSource);
      return operationAt && !sourceShouldWin;
    }

    function undo(currentSource, latestOperationAt = 0) {
      if (shouldUseOperation(pastMeta[pastMeta.length - 1] || 0, past.length, past[past.length - 1], currentSource, latestOperationAt)) {
        return { kind: "operation" };
      }
      if (!past.length) return { kind: "none" };
      pushBounded(future, futureMeta, currentSource);
      const source = past.pop();
      pastMeta.pop();
      return { kind: "source", source };
    }

    function redo(currentSource, latestOperationAt = 0) {
      if (shouldUseOperation(futureMeta[futureMeta.length - 1] || 0, future.length, future[future.length - 1], currentSource, latestOperationAt)) {
        return { kind: "operation" };
      }
      if (!future.length) return { kind: "none" };
      pushBounded(past, pastMeta, currentSource);
      const source = future.pop();
      futureMeta.pop();
      return { kind: "source", source };
    }

    function dropCurrentSnapshot(currentSource) {
      const source = normalizeSource(currentSource);
      let dropped = 0;
      while (past[past.length - 1] === source) {
        past.pop();
        pastMeta.pop();
        dropped += 1;
      }
      return dropped;
    }

    function clear() {
      past.length = 0;
      future.length = 0;
      pastMeta.length = 0;
      futureMeta.length = 0;
      batchDepth = 0;
      suppressed = false;
    }

    function setSuppressed(value) {
      suppressed = Boolean(value);
    }

    function snapshot() {
      return {
        past: [...past],
        future: [...future],
        pastMeta: [...pastMeta],
        futureMeta: [...futureMeta],
        batchDepth,
        suppressed,
      };
    }

    return {
      record,
      beginBatch,
      endBatch,
      undo,
      redo,
      dropCurrentSnapshot,
      clear,
      setSuppressed,
      snapshot,
    };
  }

  return { createSourceHistoryState };
});
