(function initAssetLoadStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCAssetLoadState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createAssetLoadStateModule() {
  const GROUPS = [
    ["critical", "critical"],
    ["priorityAssets", "priority"],
    ["lazy", "lazy"],
  ];

  function rounded(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    return Math.round(number * 1000) / 1000;
  }

  function normalizedAssetKey(value, baseUrl) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    if (raw === "index.html" || raw.endsWith("/index.html")) return "index.html";
    try {
      const url = baseUrl ? new URL(raw, baseUrl) : new URL(raw);
      return `${url.pathname.replace(/^\/+/, "")}${url.search}`;
    } catch {
      return raw.replace(/^\.\//, "").replace(/^\/+/, "");
    }
  }

  function normalizedEntry(entry, baseUrl) {
    if (!entry || typeof entry !== "object") return null;
    const entryType = String(entry.entryType || "");
    const initiatorType = String(entry.initiatorType || "");
    const key = entryType === "navigation"
      ? "index.html"
      : normalizedAssetKey(entry.name, baseUrl);
    if (!key) return null;
    return {
      key,
      durationMs: rounded(entry.duration),
      responseEndMs: rounded(entry.responseEnd),
      startTimeMs: rounded(entry.startTime),
      transferBytes: Math.max(0, Math.round(Number(entry.transferSize) || 0)),
      encodedBytes: Math.max(0, Math.round(Number(entry.encodedBodySize) || 0)),
      decodedBytes: Math.max(0, Math.round(Number(entry.decodedBodySize) || 0)),
      initiatorType: entryType || initiatorType || "resource",
    };
  }

  function entryMap(resourceEntries = [], navigationEntries = [], baseUrl = "") {
    const map = new Map();
    [...navigationEntries, ...resourceEntries].forEach((entry) => {
      const next = normalizedEntry(entry, baseUrl);
      if (!next) return;
      const current = map.get(next.key);
      if (!current || next.responseEndMs >= current.responseEndMs) {
        map.set(next.key, next);
      }
    });
    return map;
  }

  function summarizeGroup(assets, entries, slowAssetMs) {
    const expectedAssets = assets.map((asset) => normalizedAssetKey(asset)).filter(Boolean);
    let transferBytes = 0;
    let encodedBytes = 0;
    let decodedBytes = 0;
    let maxResponseEndMs = 0;
    let slowestDurationMs = 0;
    let slowestAsset = "";
    let slowCount = 0;
    const missingAssets = [];

    expectedAssets.forEach((asset) => {
      const entry = entries.get(asset);
      if (!entry) {
        missingAssets.push(asset);
        return;
      }
      transferBytes += entry.transferBytes;
      encodedBytes += entry.encodedBytes;
      decodedBytes += entry.decodedBytes;
      maxResponseEndMs = Math.max(maxResponseEndMs, entry.responseEndMs);
      if (entry.durationMs > slowestDurationMs) {
        slowestDurationMs = entry.durationMs;
        slowestAsset = asset;
      }
      if (entry.durationMs >= slowAssetMs) slowCount += 1;
    });

    const loaded = expectedAssets.length - missingAssets.length;
    return {
      expected: expectedAssets.length,
      loaded,
      missing: missingAssets.length,
      missingAssets,
      slowCount,
      slowestAsset,
      slowestDurationMs: rounded(slowestDurationMs),
      maxResponseEndMs: rounded(maxResponseEndMs),
      transferBytes,
      encodedBytes,
      decodedBytes,
    };
  }

  function createAssetLoadState(options = {}) {
    const build = String(options.build || "");
    const slowAssetMs = Number.isFinite(Number(options.slowAssetMs)) ? Number(options.slowAssetMs) : 250;
    const reportedKeys = new Set();

    function capture(input = {}) {
      const manifest = input.manifest || {};
      const baseUrl = input.baseUrl || "";
      const entries = entryMap(input.resourceEntries || [], input.navigationEntries || [], baseUrl);
      const groups = {};
      GROUPS.forEach(([manifestKey, reportKey]) => {
        groups[reportKey] = summarizeGroup(Array.isArray(manifest[manifestKey]) ? manifest[manifestKey] : [], entries, slowAssetMs);
      });
      return {
        build: String(manifest.build || build),
        capturedAtMs: rounded(input.capturedAtMs),
        groups,
      };
    }

    function telemetryPayload(report = {}) {
      const critical = report.groups?.critical || {};
      const priority = report.groups?.priority || {};
      const lazy = report.groups?.lazy || {};
      return {
        status: "ok",
        surface: "startup",
        build: String(report.build || build),
        metrics: {
          criticalExpected: critical.expected || 0,
          criticalLoaded: critical.loaded || 0,
          criticalMissing: critical.missing || 0,
          criticalSlow: critical.slowCount || 0,
          criticalTransferBytes: critical.transferBytes || 0,
          criticalSlowestDurationMs: rounded(critical.slowestDurationMs),
          priorityExpected: priority.expected || 0,
          priorityLoaded: priority.loaded || 0,
          priorityMissing: priority.missing || 0,
          lazyExpected: lazy.expected || 0,
          lazyLoaded: lazy.loaded || 0,
          lazyMissing: lazy.missing || 0,
          capturedAtMs: rounded(report.capturedAtMs),
        },
        flags: {
          criticalComplete: (critical.missing || 0) === 0,
          hasSlowCritical: (critical.slowCount || 0) > 0,
        },
      };
    }

    function claimReport(key = "startup") {
      const normalized = String(key || "startup");
      if (reportedKeys.has(normalized)) return false;
      reportedKeys.add(normalized);
      return true;
    }

    function snapshot() {
      return {
        reportedKeys: Array.from(reportedKeys).sort(),
      };
    }

    return {
      capture,
      telemetryPayload,
      claimReport,
      snapshot,
    };
  }

  return {
    createAssetLoadState,
    normalizedAssetKey,
  };
});
