(function initRuntimePerformanceStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRuntimePerformanceState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRuntimePerformanceStateModule() {
  const DEFAULT_RUNTIME_PERFORMANCE_BUDGETS = Object.freeze({
    render: 100,
    renderArrows: 32,
    rerenderConnectorLayer: 32,
    drawTempConnector: 16.7,
    moveConnectorDrag: 16.7,
    applyObjectSnapToDelta: 4,
    updateObjectSnapGuides: 4,
    moveNodeDrag: 16.7,
  });

  const TEXT_LIKE_KEY = /(text|content|latex|formula|markdown|html|url|href|title|label|message|stack|source|body|raw|value|name)/i;
  const ENUM_CHARS = /[^A-Za-z0-9_.:-]+/g;
  const MAX_SAFE_EXTRA_FIELDS = 12;
  const DEFAULT_REPORT_COOLDOWN_MS = 15000;

  function roundMs(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    return Math.round(Math.max(0, number) * 1000) / 1000;
  }

  function safeEnum(value, limit = 80) {
    return String(value ?? "")
      .trim()
      .replace(ENUM_CHARS, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, limit);
  }

  function safeMetricKey(label, suffix) {
    const clean = safeEnum(label, 40)
      .replace(/[-_.:]+([a-zA-Z0-9])/g, (_, char) => char.toUpperCase())
      .replace(/^[0-9]+/, "");
    if (!clean) return "";
    return `${clean}${suffix}`;
  }

  function sanitizeExtra(extra) {
    if (!extra || typeof extra !== "object" || Array.isArray(extra)) return {};
    const output = {};
    Object.entries(extra).slice(0, MAX_SAFE_EXTRA_FIELDS).forEach(([key, value]) => {
      if (TEXT_LIKE_KEY.test(key)) return;
      const safeKey = safeEnum(key, 48);
      if (!safeKey) return;
      if (typeof value === "number") {
        output[safeKey] = roundMs(value);
      } else if (typeof value === "boolean") {
        output[safeKey] = value;
      } else if (typeof value === "string" && value.length <= 80) {
        const clean = safeEnum(value, 80);
        if (clean) output[safeKey] = clean;
      }
    });
    return output;
  }

  function cloneLabel(label) {
    return {
      budgetMs: label.budgetMs,
      count: label.count,
      slowCount: label.slowCount,
      totalMs: label.totalMs,
      maxMs: label.maxMs,
      lastMs: label.lastMs,
      worstOverBudgetMs: label.worstOverBudgetMs,
      lastExtra: { ...label.lastExtra },
    };
  }

  function createRuntimePerformanceState(options = {}) {
    const build = safeEnum(options.build || "", 96);
    const budgets = options.budgets ? { ...options.budgets } : { ...DEFAULT_RUNTIME_PERFORMANCE_BUDGETS };
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const reportCooldownMs = Math.max(0, Number(options.reportCooldownMs ?? DEFAULT_REPORT_COOLDOWN_MS) || 0);
    const labels = new Map();
    let sampleCount = 0;
    let slowCount = 0;
    let lastReportAt = -Infinity;
    let pendingReport = false;
    let worstDurationMs = 0;
    let worstBudgetMs = 0;
    let worstOverBudgetMs = 0;

    function tracks(label) {
      return Object.prototype.hasOwnProperty.call(budgets, String(label || ""));
    }

    function budgetFor(label) {
      if (!tracks(label)) return null;
      const budget = Number(budgets[String(label || "")]);
      return Number.isFinite(budget) && budget >= 0 ? roundMs(budget) : null;
    }

    function labelMetric(label) {
      const key = String(label || "");
      const budgetMs = budgetFor(key);
      if (budgetMs === null) return null;
      if (!labels.has(key)) {
        labels.set(key, {
          budgetMs,
          count: 0,
          slowCount: 0,
          totalMs: 0,
          maxMs: 0,
          lastMs: 0,
          worstOverBudgetMs: 0,
          lastExtra: {},
        });
      }
      return labels.get(key);
    }

    function recordDuration(label, duration, extra = null) {
      const metric = labelMetric(label);
      if (!metric) return null;
      const durationMs = roundMs(duration);
      const overBudgetMs = roundMs(Math.max(0, durationMs - metric.budgetMs));
      const slow = overBudgetMs > 0;

      sampleCount += 1;
      metric.count += 1;
      metric.totalMs = roundMs(metric.totalMs + durationMs);
      metric.maxMs = Math.max(metric.maxMs, durationMs);
      metric.lastMs = durationMs;
      metric.lastExtra = sanitizeExtra(extra);

      if (durationMs > worstDurationMs) {
        worstDurationMs = durationMs;
        worstBudgetMs = metric.budgetMs;
      }
      if (overBudgetMs > metric.worstOverBudgetMs) metric.worstOverBudgetMs = overBudgetMs;
      if (overBudgetMs > worstOverBudgetMs) worstOverBudgetMs = overBudgetMs;
      if (slow) {
        slowCount += 1;
        metric.slowCount += 1;
        pendingReport = true;
      }

      return {
        label: String(label || ""),
        durationMs,
        budgetMs: metric.budgetMs,
        overBudgetMs,
        slow,
        count: metric.count,
        slowCount: metric.slowCount,
      };
    }

    function metricsPayload() {
      const metrics = {
        trackedLabelCount: Object.keys(budgets).length,
        sampleCount,
        slowCount,
        worstDurationMs,
        worstBudgetMs,
        worstOverBudgetMs,
      };
      labels.forEach((metric, label) => {
        const countKey = safeMetricKey(label, "Count");
        const slowKey = safeMetricKey(label, "SlowCount");
        const maxKey = safeMetricKey(label, "MaxMs");
        if (!countKey || !slowKey || !maxKey) return;
        metrics[countKey] = metric.count;
        metrics[slowKey] = metric.slowCount;
        metrics[maxKey] = roundMs(metric.maxMs);
      });
      return metrics;
    }

    function telemetryPayload(reason = "budget") {
      return {
        status: slowCount > 0 ? "warning" : "ok",
        surface: "runtime",
        build,
        reason: safeEnum(reason || "budget", 80),
        metrics: metricsPayload(),
        flags: {
          hasBudgetViolation: slowCount > 0,
        },
      };
    }

    function claimTelemetryPayload(reason = "budget") {
      if (!pendingReport) return null;
      const current = Number(now()) || 0;
      if (current - lastReportAt < reportCooldownMs) return null;
      lastReportAt = current;
      pendingReport = false;
      return telemetryPayload(reason);
    }

    function snapshot() {
      const labelSnapshot = {};
      labels.forEach((metric, label) => {
        labelSnapshot[label] = cloneLabel(metric);
      });
      return {
        build,
        reportCooldownMs,
        pendingReport,
        lastReportAt,
        sampleCount,
        slowCount,
        worstDurationMs,
        worstBudgetMs,
        worstOverBudgetMs,
        labels: labelSnapshot,
      };
    }

    return {
      tracks,
      recordDuration,
      telemetryPayload,
      claimTelemetryPayload,
      snapshot,
    };
  }

  return {
    DEFAULT_RUNTIME_PERFORMANCE_BUDGETS,
    createRuntimePerformanceState,
  };
});
