(function initSourceEditorState(global) {
  "use strict";

  function normalizeSource(value) {
    return String(value ?? "");
  }

  function normalizeRange(block) {
    if (!block) return null;
    const headerStart = Math.max(0, Number(block.headerStart) || 0);
    const blockEnd = Math.max(headerStart, Number(block.blockEnd) || headerStart);
    const normalized = { headerStart, blockEnd };
    if (block.id != null) normalized.id = String(block.id);
    return normalized;
  }

  function copyRange(block) {
    return block ? { ...block } : null;
  }

  function lineCountFor(value) {
    const source = normalizeSource(value);
    return source ? source.split("\n").length : 1;
  }

  function lineForOffset(value, offset) {
    const source = normalizeSource(value);
    const clampedOffset = Math.max(0, Math.min(source.length, Number(offset) || 0));
    const before = source.slice(0, clampedOffset);
    return before ? before.split("\n").length - 1 : 0;
  }

  function createSourceEditorState(options = {}) {
    let sourceValue = normalizeSource(options.initialValue);
    let highlight = null;
    const retryDelays = Array.isArray(options.selectionRetryDelays)
      ? options.selectionRetryDelays.map((delay) => Math.max(0, Number(delay) || 0))
      : [0, 80];

    function snapshot() {
      return {
        sourceLength: sourceValue.length,
        lineCount: lineCountFor(sourceValue),
        hasHighlight: Boolean(highlight),
        selectionRetryDelays: retryDelays.slice(),
      };
    }

    function setValue(nextValue) {
      sourceValue = normalizeSource(nextValue);
      return sourceValue;
    }

    function canSyncSelection(input = {}) {
      return Boolean(input.id)
        && !input.skipSourceSync
        && input.sourceAvailable !== false
        && input.paneCollapsed !== true;
    }

    function selectionAttempts(block, input = {}) {
      const normalized = normalizeRange(block);
      if (!normalized) return [];
      const focusEditor = input.focusEditor === true;
      return [
        { timing: "immediate", delayMs: null, focusEditor, block: copyRange(normalized) },
        { timing: "animation-frame", delayMs: null, focusEditor, block: copyRange(normalized) },
        ...retryDelays.map((delayMs) => ({
          timing: "timeout",
          delayMs,
          focusEditor,
          block: copyRange(normalized),
        })),
      ];
    }

    function retainHighlight(block) {
      highlight = normalizeRange(block);
      return copyRange(highlight);
    }

    function clearHighlight() {
      const hadHighlight = Boolean(highlight);
      highlight = null;
      return hadHighlight;
    }

    function scrollTopForOffset(offset, input = {}) {
      const lineHeight = Math.max(1, Number(input.lineHeight) || 20);
      const clientHeight = Math.max(0, Number(input.clientHeight) || 0);
      const anchorRatio = Number.isFinite(Number(input.anchorRatio)) ? Number(input.anchorRatio) : 0.28;
      return Math.max(0, lineForOffset(sourceValue, offset) * lineHeight - clientHeight * anchorRatio);
    }

    function blockLineMetrics(block, source = sourceValue, input = {}) {
      const value = normalizeSource(source);
      const normalized = normalizeRange(block) || { headerStart: 0, blockEnd: 0 };
      const headerStart = Math.max(0, Math.min(value.length, normalized.headerStart));
      const blockEnd = Math.max(headerStart, Math.min(value.length, normalized.blockEnd));
      const selected = value.slice(headerStart, blockEnd);
      const startLine = lineForOffset(value, headerStart);
      const lineCount = Math.max(1, selected.split("\n").length);
      const lineHeight = Math.max(1, Number(input.lineHeight) || 20);
      const paddingTop = Number(input.paddingTop) || 0;
      const scrollTop = Number(input.scrollTop) || 0;
      return {
        top: paddingTop + startLine * lineHeight - scrollTop,
        height: lineCount * lineHeight,
        startLine,
        lineCount,
      };
    }

    return {
      snapshot,
      currentValue: () => sourceValue,
      setValue,
      canSyncSelection,
      selectionAttempts,
      retainHighlight,
      highlight: () => copyRange(highlight),
      clearHighlight,
      scrollTopForOffset,
      blockLineMetrics,
    };
  }

  const api = { createSourceEditorState };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.TOMCSourceEditorState = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
