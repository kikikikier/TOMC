(function initConnectorRenderSchedulerModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCConnectorRenderScheduler = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createConnectorRenderSchedulerModule(root) {
  function toArray(value) {
    return Array.isArray(value) ? value : [...(value || [])];
  }

  function positiveNumber(value, fallback, minimum = 1) {
    const number = Number(value);
    const resolved = Number.isFinite(number) && number > 0 ? number : fallback;
    if (!Number.isFinite(resolved)) return resolved;
    return Math.max(minimum, resolved);
  }

  function createConnectorRenderScheduler(config = {}) {
    const defaults = config.defaults || {};
    const now = typeof config.now === "function"
      ? config.now
      : () => (root.performance?.now ? root.performance.now() : Date.now());
    const requestFrame = typeof config.requestFrame === "function"
      ? config.requestFrame
      : (callback) => root.requestAnimationFrame(callback);
    const cancelFrame = typeof config.cancelFrame === "function"
      ? config.cancelFrame
      : (id) => root.cancelAnimationFrame?.(id);
    let queue = null;
    let queueFrame = null;

    function runBatch(arrowIds = [], startIndex = 0, options = {}, updateOne = () => true) {
      const ids = toArray(arrowIds);
      if (!ids.length) return { ok: true, nextIndex: ids.length, updated: 0, skipped: 0 };
      const maxRoutes = positiveNumber(options.maxRoutes, Infinity);
      const routeBudgetMs = positiveNumber(options.routeBudgetMs, Infinity, 0);
      const started = now();
      let updated = 0;
      let skipped = 0;
      let nextIndex = Math.max(0, Number(startIndex) || 0);
      for (let index = nextIndex; index < ids.length; index += 1) {
        if (updated >= maxRoutes || (updated > 0 && now() - started >= routeBudgetMs)) {
          skipped = ids.length - index;
          nextIndex = index;
          break;
        }
        const result = updateOne(ids[index], index);
        if (result === false) {
          return { ok: false, nextIndex: index, updated, skipped: ids.length - index };
        }
        if (!result || result.updated !== false) updated += 1;
        nextIndex = index + 1;
      }
      return { ok: true, nextIndex, updated, skipped };
    }

    function queueOptions(options = {}) {
      return {
        ...options,
        maxRoutes: positiveNumber(
          options.queueMaxRoutes || options.maxRoutes,
          defaults.commitMaxRoutes || Infinity,
        ),
        routeBudgetMs: positiveNumber(
          options.queueRouteBudgetMs || options.routeBudgetMs,
          defaults.commitRouteBudgetMs || Infinity,
        ),
      };
    }

    function scheduleQueue(arrowIds = [], options = {}, updateOne = () => true) {
      const ids = toArray(arrowIds);
      if (!ids.length) return null;
      queue = {
        ids,
        cursor: 0,
        options: queueOptions(options),
        updateOne,
      };
      if (!queueFrame) queueFrame = requestFrame(flushQueue);
      return queueState();
    }

    function flushQueue() {
      queueFrame = null;
      if (!queue?.ids?.length) {
        queue = null;
        return null;
      }
      const result = runBatch(queue.ids, queue.cursor, queue.options, queue.updateOne);
      if (!result.ok || result.nextIndex >= queue.ids.length) {
        queue = null;
        return result;
      }
      queue.cursor = result.nextIndex;
      queueFrame = requestFrame(flushQueue);
      return result;
    }

    function cancelQueue() {
      if (queueFrame) cancelFrame(queueFrame);
      queueFrame = null;
      queue = null;
    }

    function update(arrowIds = [], options = {}, updateOne = () => true) {
      const ids = toArray(arrowIds);
      if (!ids.length) return true;
      const result = runBatch(ids, 0, options, updateOne);
      if (result.ok && options.queueRemaining && result.nextIndex < ids.length) {
        scheduleQueue(ids.slice(result.nextIndex), options, updateOne);
      }
      return result.ok;
    }

    function commitUpdateOptions(options = {}) {
      return {
        ...options,
        maxRoutes: positiveNumber(options.maxRoutes, defaults.commitMaxRoutes || Infinity),
        routeBudgetMs: positiveNumber(options.routeBudgetMs, defaults.commitRouteBudgetMs || Infinity),
        queueRemaining: options.queueRemaining !== false,
        queueMaxRoutes: positiveNumber(
          options.queueMaxRoutes || options.maxRoutes,
          defaults.commitMaxRoutes || Infinity,
        ),
        queueRouteBudgetMs: positiveNumber(
          options.queueRouteBudgetMs || options.routeBudgetMs,
          defaults.commitRouteBudgetMs || Infinity,
        ),
      };
    }

    function queueState() {
      return queue ? { pending: queue.ids.length - queue.cursor, cursor: queue.cursor } : null;
    }

    return {
      runBatch,
      update,
      scheduleQueue,
      flushQueue,
      cancelQueue,
      commitUpdateOptions,
      queueState,
    };
  }

  return { createConnectorRenderScheduler };
});
