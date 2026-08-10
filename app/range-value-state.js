(function initRangeValueStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRangeValueState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRangeValueStateModule() {
  const RANGE_TOKEN_PATTERN = /\[\s*([-+]?\d+(?:[.,]\d+)?)\s*;\s*([-+]?\d+(?:[.,]\d+)?)\s*(?:\|\s*([-+]?\d+(?:[.,]\d+)?))?\s*(?:=\s*([-+]?\d+(?:[.,]\d+)?))?\s*\]/g;
  const MAX_RANGE_VALUES = 10000;

  function parseRangeToken(input) {
    const raw = String(input || "").trim();
    const match = raw.match(/^\[\s*([-+]?\d+(?:[.,]\d+)?)\s*;\s*([-+]?\d+(?:[.,]\d+)?)\s*(?:\|\s*([-+]?\d+(?:[.,]\d+)?))?\s*(?:=\s*([-+]?\d+(?:[.,]\d+)?))?\s*\]$/);
    if (!match) return { ok: false, reason: "syntax", raw };
    const start = parseDecimal(match[1]);
    const end = parseDecimal(match[2]);
    const explicitStep = match[3] !== undefined;
    const rawStep = explicitStep ? parseDecimal(match[3]) : defaultRangeStep(start, end);
    const explicitCurrent = match[4] !== undefined;
    const current = explicitCurrent ? parseDecimal(match[4]) : NaN;
    if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(rawStep) || rawStep === 0) {
      return { ok: false, reason: "number", raw };
    }
    if (explicitCurrent && !Number.isFinite(current)) return { ok: false, reason: "current", raw };
    const step = normalizeStepDirection(start, end, rawStep);
    const precision = rangePrecision(explicitStep ? match[3] : String(step));
    const range = { ok: true, raw, start, end, step, explicitStep, precision };
    if (explicitCurrent) {
      range.current = current;
      range.explicitCurrent = true;
    }
    return range;
  }

  function parseDecimal(value) {
    const number = Number(String(value || "").trim().replace(",", "."));
    return Number.isFinite(number) ? number : NaN;
  }

  function defaultRangeStep(start, end) {
    return start <= end ? 1 : -1;
  }

  function normalizeStepDirection(start, end, step) {
    if (start <= end) return Math.abs(step);
    return -Math.abs(step);
  }

  function rangePrecision(value) {
    const text = String(value ?? "").trim().replace(",", ".");
    if (!text.includes(".")) return 0;
    return text.split(".")[1].replace(/0+$/, "").length;
  }

  function decimalPlaces(value) {
    const text = String(value ?? "").trim().replace(",", ".");
    if (!text.includes(".")) return 0;
    return text.split(".")[1].length;
  }

  function rangeValues(input) {
    const range = typeof input === "string" ? parseRangeToken(input) : input;
    if (!range?.ok) return [];
    const precision = Math.min(10, Math.max(range.precision || 0, decimalPlaces(range.start), decimalPlaces(range.end), decimalPlaces(range.step)));
    const values = [];
    let value = range.start;
    const step = range.step;
    const forward = step > 0;
    const epsilon = Math.abs(step) / 1000000;
    for (let index = 0; index < MAX_RANGE_VALUES; index += 1) {
      if (forward ? value > range.end + epsilon : value < range.end - epsilon) break;
      values.push(roundRangeValue(value, precision));
      value += step;
    }
    return values;
  }

  function roundRangeValue(value, precision) {
    const factor = 10 ** Math.max(0, Math.min(10, Number(precision) || 0));
    return Math.round((Number(value) || 0) * factor) / factor;
  }

  function formatNumber(value, precision = null) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "0";
    const fixedPrecision = precision === null ? Math.min(10, decimalPlaces(number)) : Math.max(0, Math.min(10, Number(precision) || 0));
    const text = fixedPrecision > 0 ? number.toFixed(fixedPrecision) : String(Math.round(number));
    return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
  }

  function formatRangeToken(input) {
    const range = input?.ok ? input : normalizeRangeObject(input);
    if (!range.ok) return "";
    const defaultStep = defaultRangeStep(range.start, range.end);
    const explicitStep = range.explicitStep || Math.abs(Number(range.step) - defaultStep) > 1e-9;
    const start = formatNumber(range.start, decimalPlaces(range.start));
    const end = formatNumber(range.end, decimalPlaces(range.end));
    const currentSuffix = range.explicitCurrent || Number.isFinite(Number(range.current))
      ? `=${formatDisplayValue(range)}`
      : "";
    if (!explicitStep) return `[${start};${end}${currentSuffix}]`;
    const stepPrecision = Math.max(decimalPlaces(range.step), range.precision || 0);
    return `[${start};${end}|${formatNumber(range.step, stepPrecision)}${currentSuffix}]`;
  }

  function normalizeRangeObject(input = {}) {
    const start = parseDecimal(input.start);
    const end = parseDecimal(input.end);
    const rawStep = input.step === undefined ? defaultRangeStep(start, end) : parseDecimal(input.step);
    if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(rawStep) || rawStep === 0) {
      return { ok: false, reason: "number", raw: "" };
    }
    const step = normalizeStepDirection(start, end, rawStep);
    const range = {
      ok: true,
      raw: input.raw || "",
      start,
      end,
      step,
      explicitStep: Boolean(input.explicitStep || input.step !== undefined),
      precision: Math.max(0, Number(input.precision ?? rangePrecision(String(step))) || 0),
    };
    const hasCurrent = input.current !== undefined && input.current !== null && String(input.current).trim() !== "";
    const current = hasCurrent ? parseDecimal(input.current) : NaN;
    if (hasCurrent && Number.isFinite(current)) {
      range.current = current;
      range.explicitCurrent = Boolean(input.explicitCurrent || input.current !== undefined);
    }
    return range;
  }

  function stepFromPrecision(start, end, precision) {
    const direction = Number(start) <= Number(end) ? 1 : -1;
    const safePrecision = Math.max(0, Math.min(6, Number(precision) || 0));
    return direction * (1 / (10 ** safePrecision));
  }

  function adjustRangePrecision(input, delta) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return range;
    const precision = Math.max(0, Math.min(6, (range.precision || 0) + (Number(delta) || 0)));
    return clampRangeCurrent({
      ...range,
      step: stepFromPrecision(range.start, range.end, precision),
      precision,
      explicitStep: precision > 0 || range.explicitStep,
    });
  }

  function updateRangeStep(input, step) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    const rawStep = parseDecimal(step);
    if (!range.ok || !Number.isFinite(rawStep) || rawStep === 0) return { ...range, ok: false, reason: "step" };
    const nextStep = normalizeStepDirection(range.start, range.end, rawStep);
    return clampRangeCurrent({
      ...range,
      step: nextStep,
      precision: rangePrecision(String(step)),
      explicitStep: true,
    });
  }

  function selectedRangeIndex(input) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return -1;
    const values = rangeValues(range);
    if (!values.length) return -1;
    if (!Number.isFinite(Number(range.current))) return 0;
    const target = Number(range.current);
    let selected = 0;
    let bestDistance = Infinity;
    values.forEach((value, index) => {
      const distance = Math.abs(value - target);
      if (distance < bestDistance) {
        selected = index;
        bestDistance = distance;
      }
    });
    return selected;
  }

  function selectedRangeValue(input) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return 0;
    const values = rangeValues(range);
    if (!values.length) return 0;
    const index = selectedRangeIndex(range);
    return values[Math.max(0, Math.min(values.length - 1, index))];
  }

  function updateRangeCurrent(input, value) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return range;
    const parsedValue = parseDecimal(value);
    if (!Number.isFinite(parsedValue)) return { ...range, ok: false, reason: "current" };
    return clampRangeCurrent({ ...range, current: parsedValue, explicitCurrent: true });
  }

  function updateRangeCurrentIndex(input, index) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return range;
    const values = rangeValues(range);
    if (!values.length) return { ...range, ok: false, reason: "empty" };
    const selected = Math.max(0, Math.min(values.length - 1, Math.round(Number(index) || 0)));
    return { ...range, current: values[selected], explicitCurrent: true };
  }

  function clampRangeCurrent(input) {
    const range = input?.ok ? input : normalizeRangeObject(input);
    if (!range.ok || !Number.isFinite(Number(range.current))) return range;
    const values = rangeValues(range);
    if (!values.length) return range;
    const index = selectedRangeIndex(range);
    return { ...range, current: values[index], explicitCurrent: Boolean(range.explicitCurrent) };
  }

  function formatDisplayValue(input) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return "";
    const precision = Math.max(range.precision || 0, decimalPlaces(range.start), decimalPlaces(range.end), decimalPlaces(range.step), decimalPlaces(range.current));
    return formatNumber(selectedRangeValue(range), precision);
  }

  function findRangeTokenAt(text, caretOffset = 0) {
    const source = String(text || "");
    const offset = Math.max(0, Math.min(source.length, Number(caretOffset) || 0));
    let match;
    RANGE_TOKEN_PATTERN.lastIndex = 0;
    while ((match = RANGE_TOKEN_PATTERN.exec(source))) {
      const start = match.index;
      const end = start + match[0].length;
      if (offset >= start && offset <= end) {
        const range = parseRangeToken(match[0]);
        if (range.ok) return { start, end, raw: match[0], range };
      }
    }
    RANGE_TOKEN_PATTERN.lastIndex = 0;
    while ((match = RANGE_TOKEN_PATTERN.exec(source))) {
      const range = parseRangeToken(match[0]);
      if (range.ok) return { start: match.index, end: match.index + match[0].length, raw: match[0], range };
    }
    return null;
  }

  function findRangeTokens(text) {
    const source = String(text || "");
    const tokens = [];
    let match;
    RANGE_TOKEN_PATTERN.lastIndex = 0;
    while ((match = RANGE_TOKEN_PATTERN.exec(source))) {
      const range = parseRangeToken(match[0]);
      if (range.ok) {
        tokens.push({
          start: match.index,
          end: match.index + match[0].length,
          raw: match[0],
          range,
        });
      }
    }
    RANGE_TOKEN_PATTERN.lastIndex = 0;
    return tokens;
  }

  function replaceRangeTokenAt(text, token, nextRange) {
    const source = String(text || "");
    const start = Math.max(0, Math.min(source.length, Number(token?.start) || 0));
    const end = Math.max(start, Math.min(source.length, Number(token?.end) || start));
    const replacement = formatRangeToken(nextRange);
    return `${source.slice(0, start)}${replacement}${source.slice(end)}`;
  }

  function rangeSummary(input) {
    const range = typeof input === "string" ? parseRangeToken(input) : normalizeRangeObject(input);
    if (!range.ok) return "";
    const values = rangeValues(range);
    return `current ${formatDisplayValue(range)}, ${formatNumber(range.start, decimalPlaces(range.start))} to ${formatNumber(range.end, decimalPlaces(range.end))}, step ${formatNumber(range.step, Math.max(range.precision || 0, decimalPlaces(range.step)))}, ${values.length} values`;
  }

  function isRangeToken(value) {
    return parseRangeToken(value).ok;
  }

  return {
    parseRangeToken,
    rangeValues,
    formatRangeToken,
    formatDisplayValue,
    adjustRangePrecision,
    updateRangeStep,
    updateRangeCurrent,
    updateRangeCurrentIndex,
    selectedRangeValue,
    selectedRangeIndex,
    findRangeTokenAt,
    findRangeTokens,
    replaceRangeTokenAt,
    rangeSummary,
    isRangeToken,
  };
});
