(function initTomcAwarenessCursor(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCAwarenessCursor = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTomcAwarenessCursor() {
  const DEFAULT_OPTIONS = {
    semanticMinIntervalMs: 140,
    cursorMinIntervalMs: 280,
    heartbeatMs: 12000,
    cursorMinDeltaPx: 8,
    interpolationDelayMs: 70,
    maxExtrapolationMs: 0,
    sampleTtlMs: 900,
    staleMs: 24000,
    maxSamples: 8,
    interpolationDelayRatio: 0.8,
    maxAdaptiveInterpolationDelayMs: 220,
  };

  function withDefaults(options = {}) {
    return { ...DEFAULT_OPTIONS, ...(options || {}) };
  }

  function finiteNumber(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
  }

  function roundedCoord(value) {
    const numeric = finiteNumber(value);
    return numeric === null ? null : Math.round(numeric * 1000) / 1000;
  }

  function normalizePoint(cursor) {
    const x = roundedCoord(cursor?.x);
    const y = roundedCoord(cursor?.y);
    if (x === null || y === null) return null;
    return { x, y };
  }

  function normalizeCursorSignature(cursor) {
    const point = normalizePoint(cursor);
    if (!point) return "";
    return `${point.x}:${point.y}`;
  }

  function cursorMovedEnough(current, previous, options = {}) {
    const settings = withDefaults(options);
    const currentPoint = normalizePoint(current);
    if (!currentPoint) return false;
    const previousPoint = normalizePoint(previous);
    if (!previousPoint) return true;
    return Math.hypot(currentPoint.x - previousPoint.x, currentPoint.y - previousPoint.y) >= settings.cursorMinDeltaPx;
  }

  function shouldPublishPresence({
    force = false,
    now = 0,
    lastSent = 0,
    lastCursorSent = 0,
    signature = "",
    lastSignature = "",
    cursorMoved = false,
    options = {},
  } = {}) {
    const settings = withDefaults(options);
    if (force) return true;
    if (!lastSent) return true;
    const semanticChanged = signature !== lastSignature;
    if (semanticChanged) return now - lastSent >= settings.semanticMinIntervalMs;
    if (cursorMoved) {
      const cursorBaseline = lastCursorSent || lastSent;
      return now - cursorBaseline >= settings.cursorMinIntervalMs;
    }
    return now - lastSent >= settings.heartbeatMs;
  }

  function cursorSentAt(cursor) {
    const sentAt = finiteNumber(cursor?.sentAt ?? cursor?.t);
    return sentAt !== null && sentAt > 0 ? sentAt : 0;
  }

  function createRemoteCursorState(cursor, now = 0) {
    const point = normalizePoint(cursor) || { x: 0, y: 0 };
    const sentAt = cursorSentAt(cursor);
    return {
      x: point.x,
      y: point.y,
      samples: [{ x: point.x, y: point.y, at: now }],
      lastCursorSignature: normalizeCursorSignature(point),
      latestCursorSentAt: sentAt,
      lastReceivedAt: now,
    };
  }

  function pruneRemoteCursorSamples(state, now, options = {}) {
    const settings = withDefaults(options);
    const samples = state.samples || (state.samples = []);
    while (samples.length > settings.maxSamples) samples.shift();
    while (samples.length > 2 && now - samples[0].at > settings.sampleTtlMs) samples.shift();
  }

  function appendRemoteCursorSample(state, cursor, now = 0, options = {}) {
    const point = normalizePoint(cursor);
    if (!state || !point) return false;
    state.lastReceivedAt = now;
    const sentAt = cursorSentAt(cursor);
    if (sentAt && state.latestCursorSentAt && sentAt <= state.latestCursorSentAt) return false;
    if (sentAt) state.latestCursorSentAt = sentAt;
    const signature = normalizeCursorSignature(point);
    if (state.lastCursorSignature === signature) {
      pruneRemoteCursorSamples(state, now, options);
      return false;
    }
    state.lastCursorSignature = signature;
    const samples = state.samples || (state.samples = []);
    const previous = samples[samples.length - 1];
    if (previous && Math.hypot(previous.x - point.x, previous.y - point.y) < 0.001) {
      pruneRemoteCursorSamples(state, now, options);
      return false;
    }
    samples.push({ x: point.x, y: point.y, at: now });
    pruneRemoteCursorSamples(state, now, options);
    return true;
  }

  function remoteCursorEffectiveDelay(state, options = {}) {
    const settings = withDefaults(options);
    const samples = state?.samples || [];
    const latest = samples[samples.length - 1];
    const previous = samples[samples.length - 2];
    if (!latest || !previous) return settings.interpolationDelayMs;
    const interval = latest.at - previous.at;
    if (!Number.isFinite(interval) || interval <= 0) return settings.interpolationDelayMs;
    const adaptiveDelay = Math.min(
      settings.maxAdaptiveInterpolationDelayMs,
      Math.max(settings.interpolationDelayMs, interval * settings.interpolationDelayRatio),
    );
    return adaptiveDelay;
  }

  function interpolatedRemoteCursorPoint(state, timestamp = 0, options = {}) {
    const settings = withDefaults(options);
    const samples = state?.samples || [];
    if (!samples.length) return { x: state?.x || 0, y: state?.y || 0 };
    const renderAt = timestamp - remoteCursorEffectiveDelay(state, settings);
    while (samples.length > 2 && samples[1].at < renderAt - settings.sampleTtlMs) samples.shift();
    if (samples.length === 1 || renderAt <= samples[0].at) return { x: samples[0].x, y: samples[0].y };
    for (let index = 1; index < samples.length; index += 1) {
      const previous = samples[index - 1];
      const next = samples[index];
      if (renderAt > next.at) continue;
      const span = Math.max(1, next.at - previous.at);
      const t = Math.max(0, Math.min(1, (renderAt - previous.at) / span));
      return {
        x: previous.x + (next.x - previous.x) * t,
        y: previous.y + (next.y - previous.y) * t,
      };
    }
    const latest = samples[samples.length - 1];
    const previous = samples[samples.length - 2];
    if (!previous) return { x: latest.x, y: latest.y };
    const elapsed = Math.min(settings.maxExtrapolationMs, Math.max(0, renderAt - latest.at));
    const span = Math.max(1, latest.at - previous.at);
    return {
      x: latest.x + ((latest.x - previous.x) / span) * elapsed,
      y: latest.y + ((latest.y - previous.y) / span) * elapsed,
    };
  }

  function remoteCursorView(state, timestamp = 0, options = {}) {
    const settings = withDefaults(options);
    const point = interpolatedRemoteCursorPoint(state, timestamp, settings);
    const lastReceivedAt = Number(state?.lastReceivedAt || 0);
    const stale = Boolean(lastReceivedAt && timestamp - lastReceivedAt > settings.staleMs);
    return {
      x: point.x,
      y: point.y,
      stale,
      opacity: stale ? 0.35 : 1,
    };
  }

  function remoteCursorAnimationActive(state, timestamp = 0, options = {}) {
    const settings = withDefaults(options);
    const samples = state?.samples || [];
    const latest = samples[samples.length - 1];
    if (!latest) return false;
    const delay = remoteCursorEffectiveDelay(state, settings);
    return timestamp - latest.at < delay + settings.maxExtrapolationMs + 16;
  }

  function createAwarenessCursorController(options = {}) {
    const settings = withDefaults(options);
    const remoteStates = new Map();

    return {
      options: settings,
      cursorMovedEnough(current, previous) {
        return cursorMovedEnough(current, previous, settings);
      },
      shouldPublishPresence(input = {}) {
        return shouldPublishPresence({ ...input, options: settings });
      },
      ingestRemoteCursor(clientId, cursor, now = 0) {
        if (!clientId) return null;
        let state = remoteStates.get(clientId);
        if (!state) {
          state = createRemoteCursorState(cursor, now, settings);
          remoteStates.set(clientId, state);
          return state;
        }
        appendRemoteCursorSample(state, cursor, now, settings);
        return state;
      },
      remoteCursorState(clientId) {
        return remoteStates.get(clientId) || null;
      },
      remoteCursorViews(now = 0) {
        return [...remoteStates.entries()].map(([clientId, state]) => ({
          clientId,
          ...remoteCursorView(state, now, settings),
        }));
      },
      removeRemoteCursor(clientId) {
        remoteStates.delete(clientId);
      },
      reset() {
        remoteStates.clear();
      },
    };
  }

  return {
    DEFAULT_OPTIONS,
    appendRemoteCursorSample,
    createAwarenessCursorController,
    createRemoteCursorState,
    cursorMovedEnough,
    interpolatedRemoteCursorPoint,
    normalizeCursorSignature,
    remoteCursorAnimationActive,
    remoteCursorEffectiveDelay,
    remoteCursorView,
    shouldPublishPresence,
  };
});
