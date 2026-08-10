(function initPerfAuditStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPerfAuditState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPerfAuditStateModule() {
  function cloneExtra(extra) {
    if (!extra || typeof extra !== "object") return extra;
    if (Array.isArray(extra)) return [...extra];
    return { ...extra };
  }

  function cloneMetric(metric) {
    if (!metric) return null;
    return {
      count: metric.count,
      total: metric.total,
      max: metric.max,
      last: metric.last,
      extra: cloneExtra(metric.extra),
    };
  }

  function emptyMetric() {
    return {
      count: 0,
      total: 0,
      max: 0,
      last: 0,
      extra: null,
    };
  }

  function createPerfAuditState() {
    const metrics = new Map();
    let renderFramePending = false;

    function metricFor(label) {
      const key = String(label || "");
      const metric = metrics.get(key) || emptyMetric();
      metrics.set(key, metric);
      return metric;
    }

    function recordDuration(label, duration, extra = null) {
      const metric = metricFor(label);
      const safeDuration = Math.max(0, Number(duration) || 0);
      metric.count += 1;
      metric.total += safeDuration;
      metric.max = Math.max(metric.max, safeDuration);
      metric.last = safeDuration;
      metric.extra = cloneExtra(extra);
      return cloneMetric(metric);
    }

    function recordCount(label, extra = null) {
      const metric = metricFor(label);
      metric.count += 1;
      metric.extra = cloneExtra(extra);
      return cloneMetric(metric);
    }

    function metric(label) {
      return cloneMetric(metrics.get(String(label || "")));
    }

    function rowsByMax() {
      return [...metrics.entries()]
        .sort((a, b) => (b[1].max || 0) - (a[1].max || 0))
        .map(([label, item]) => ({
          label,
          count: item.count,
          total: item.total,
          max: item.max,
          last: item.last,
          avg: item.count ? item.total / item.count : 0,
          extra: cloneExtra(item.extra),
        }));
    }

    function claimRenderFrame() {
      if (renderFramePending) return false;
      renderFramePending = true;
      return true;
    }

    function finishRenderFrame() {
      renderFramePending = false;
    }

    function snapshot() {
      return {
        metrics: rowsByMax(),
        renderFramePending,
      };
    }

    return {
      recordDuration,
      recordCount,
      metric,
      rowsByMax,
      claimRenderFrame,
      finishRenderFrame,
      snapshot,
    };
  }

  return { createPerfAuditState };
});
