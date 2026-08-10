(function initBoardDocumentModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardDocument = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardDocumentModule() {
  function parse(source) {
    const meta = {};
    let body = String(source || "").replace(/\r\n/g, "\n");
    const fm = body.match(/^---\n([\s\S]*?)\n---\n?/);
    if (fm) {
      fm[1].split("\n").forEach((line) => {
        const match = line.match(/^([A-Za-z0-9_-]+):\s*(.+)$/);
        if (match) meta[match[1]] = match[2].trim();
      });
      body = body.slice(fm[0].length);
    }

    const lines = body.split("\n");
    const blocks = [];
    for (let i = 0; i < lines.length; i += 1) {
      const start = lines[i].match(/^:::(?:(\w+)|&([A-Z0-9]{5})&)\s*(.*)$/);
      if (!start) continue;

      const pluginCode = start[2] || "";
      const type = pluginCode ? "plugin" : start[1];
      const blockType = pluginCode ? `&${pluginCode}&` : type;
      const header = start[3].trim();
      const content = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== ":::") {
        content.push(lines[i]);
        i += 1;
      }
      if (i >= lines.length) {
        throw new Error(`Block "${blockType}" is missing a closing :::`);
      }
      blocks.push({ type, blockType, pluginCode, header, content: content.join("\n").trim() });
    }

    return { meta, blocks: blocksWithStableIds(blocks).map(({ block, id }) => parseBlockHeader(block, id)) };
  }

  function explicitBlockIdFromHeader(header) {
    const idMatch = String(header || "").match(/(?:^|\s)#([A-Za-z][\w-]*)(?=\s|$)/);
    return idMatch ? idMatch[1] : "";
  }

  function blocksWithStableIds(blocks) {
    const assigned = assignStableBlockIds(blocks);
    const aliases = new Map();
    return blocks.map((block, index) => {
      const { explicitId, id } = assigned[index];
      const header = rewriteHeaderPointRefs(block.header, aliases);
      if (explicitId) aliases.set(explicitId, id);
      return {
        block: { ...block, header },
        id,
      };
    });
  }

  function assignStableBlockIds(blocks) {
    const reservedExplicitIds = new Set(blocks.map((block) => explicitBlockIdFromHeader(block.header)).filter(Boolean));
    const usedIds = new Set();
    const typeCounts = new Map();
    const explicitCounts = new Map();
    return blocks.map((block) => {
      const explicitId = explicitBlockIdFromHeader(block.header);
      if (!explicitId) {
        return {
          id: nextImplicitBlockId(block.type, typeCounts, usedIds, reservedExplicitIds),
          explicitId: "",
          implicit: true,
          duplicate: false,
        };
      }

      advanceBlockTypeCounter(block.type, typeCounts);
      const count = (explicitCounts.get(explicitId) || 0) + 1;
      explicitCounts.set(explicitId, count);
      const duplicate = usedIds.has(explicitId);
      const id = duplicate ? nextDuplicateBlockId(explicitId, count, usedIds, reservedExplicitIds) : explicitId;
      usedIds.add(id);
      return { id, explicitId, implicit: false, duplicate };
    });
  }

  function advanceBlockTypeCounter(type, typeCounts) {
    const safeType = String(type || "block").replace(/[^\w-]/g, "") || "block";
    const count = (typeCounts.get(safeType) || 0) + 1;
    typeCounts.set(safeType, count);
    return { safeType, count };
  }

  function nextImplicitBlockId(type, typeCounts, usedIds, reservedIds = new Set()) {
    const { safeType, count } = advanceBlockTypeCounter(type, typeCounts);
    let id = `auto-${safeType}-${count}`;
    let suffix = 2;
    while (usedIds.has(id) || reservedIds.has(id)) {
      id = `auto-${safeType}-${count}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);
    return id;
  }

  function nextDuplicateBlockId(baseId, count, usedIds, reservedIds = new Set()) {
    const suffixBase = Math.max(2, Number(count) || 2);
    let id = `${baseId}-${suffixBase}`;
    let suffix = 2;
    while (usedIds.has(id) || reservedIds.has(id)) {
      id = `${baseId}-${suffixBase}-${suffix}`;
      suffix += 1;
    }
    return id;
  }

  function rewriteHeaderPointRefs(header, aliases) {
    if (!aliases?.size) return header;
    return String(header || "").replace(
      /\b([A-Za-z][\w-]*)(\.(?:center|top|right|bottom|left|topleft|topright|bottomright|bottomleft))\b/gi,
      (match, id, point) => `${aliases.get(id) || id}${point}`,
    );
  }

  function parseBlockHeader(block, fallbackId) {
    const id = fallbackId || explicitBlockIdFromHeader(block.header) || `${block.type}-${Math.random().toString(36).slice(2, 8)}`;
    const props = {
      id,
      type: block.type,
      blockType: block.blockType || block.type,
      pluginCode: block.pluginCode || "",
      content: block.content,
      headerSource: block.header,
    };
    let header = block.header.replace(/(^|\s)#([A-Za-z][\w-]*)(?=\s|$)/, "$1 ");

    for (const match of header.matchAll(/(\w+)\(([^)]*)\)/g)) {
      props[match[1]] = match[2].trim();
    }
    header = header.replace(/(\w+)\(([^)]*)\)/g, " ");

    for (const match of header.matchAll(/(\w+)="([^"]*)"/g)) {
      props[match[1]] = match[2];
    }
    header = header.replace(/(\w+)="([^"]*)"/g, " ");

    for (const match of header.matchAll(/(\w+)=([^\s]+)/g)) {
      props[match[1]] = match[2];
    }

    return props;
  }

  function scanBlockRanges(source) {
    const text = String(source || "");
    const startRe = /^:::(?:(\w+)|&([A-Z0-9]{5})&)\s*(.*)$/gm;
    const ranges = [];
    let match;
    while ((match = startRe.exec(text))) {
      const headerStart = match.index;
      const headerEnd = headerStart + match[0].length;
      const closeRe = /^:::$/gm;
      closeRe.lastIndex = headerEnd;
      const close = closeRe.exec(text);
      if (!close) break;
      ranges.push({
        type: match[2] ? "plugin" : match[1],
        blockType: match[2] ? `&${match[2]}&` : match[1],
        pluginCode: match[2] || "",
        header: match[0],
        headerSource: match[3].trim(),
        headerStart,
        headerEnd,
        contentStart: text[headerEnd] === "\n" ? headerEnd + 1 : headerEnd,
        contentEnd: close.index,
        blockEnd: close.index + close[0].length,
      });
      startRe.lastIndex = close.index + close[0].length;
    }

    const assigned = assignStableBlockIds(ranges.map((block) => ({ type: block.type, header: block.headerSource })));
    return ranges.map((block, index) => {
      const { id, explicitId, implicit, duplicate } = assigned[index];
      return {
        ...block,
        id,
        explicitId,
        implicit,
        duplicate,
      };
    });
  }

  function getBlockRangeById(source, id) {
    return scanBlockRanges(source).find((block) => block.id === id) || null;
  }

  function ensureBlockHeaderId(header, id) {
    if (!id) return header;
    const existing = explicitBlockIdFromHeader(header);
    if (existing === id) return header;
    if (existing) {
      return String(header).replace(/(^|\s)#([A-Za-z][\w-]*)(?=\s|$)/, `$1#${id}`);
    }
    return String(header).replace(/^:::(?:(\w+)|&([A-Z0-9]{5})&)(.*)$/, (_match, type, pluginCode, rest) => `:::${pluginCode ? `&${pluginCode}&` : type} #${id}${rest || ""}`);
  }

  function replaceBlockHeader(source, id, updater) {
    const block = getBlockRangeById(source, id);
    if (!block) return unchanged(source);
    const updatedHeader = typeof updater === "function" ? updater(block.header) : updater;
    const nextHeader = ensureBlockHeaderId(updatedHeader, id);
    if (nextHeader === block.header) return unchanged(source);
    return changed(String(source || "").slice(0, block.headerStart) + nextHeader + String(source || "").slice(block.headerEnd));
  }

  function replaceBlockContent(source, id, content) {
    const text = String(source || "");
    const block = getBlockRangeById(text, id);
    if (!block) return unchanged(text);
    const nextContent = `${String(content ?? "").trimEnd()}\n`;
    const nextHeader = ensureBlockHeaderId(block.header, id);
    const headerDelta = nextHeader.length - block.header.length;
    if (nextHeader === block.header && text.slice(block.contentStart, block.contentEnd) === nextContent) return unchanged(text);
    let nextSource = text;
    if (nextHeader !== block.header) {
      nextSource = nextSource.slice(0, block.headerStart) + nextHeader + nextSource.slice(block.headerEnd);
    }
    const contentStart = block.contentStart + headerDelta;
    const contentEnd = block.contentEnd + headerDelta;
    return changed(nextSource.slice(0, contentStart) + nextContent + nextSource.slice(contentEnd));
  }

  function setHeaderCall(source, id, key, value) {
    return replaceBlockHeader(source, id, (header) => {
      const token = `${key}(${value})`;
      const re = new RegExp(`${escapeRegExp(key)}\\([^)]*\\)`);
      return re.test(header) ? header.replace(re, token) : `${header} ${token}`;
    });
  }

  function setHeaderKey(source, id, key, value, quoted = false) {
    return replaceBlockHeader(source, id, (header) => setHeaderKeyInLine(header, key, value, quoted));
  }

  function setHeaderKeyInLine(header, key, value, quoted = false) {
    const re = new RegExp(`\\s+${escapeRegExp(key)}=("[^"]*"|[^\\s]+)`);
    if (value === null || value === undefined || value === "") return header.replace(re, "");
    const raw = String(value);
    const formatted = quoted || /\s/.test(raw) ? `${key}="${raw.replace(/"/g, "&quot;")}"` : `${key}=${raw}`;
    return re.test(header) ? header.replace(re, ` ${formatted}`) : `${header} ${formatted}`;
  }

  function removeBlock(source, id) {
    const text = String(source || "");
    const block = getBlockRangeById(text, id);
    if (!block) return unchanged(text);
    let start = block.headerStart;
    let end = block.blockEnd;
    if (text[end] === "\n") end += 1;
    if (text.slice(Math.max(0, start - 2), start) === "\n\n") start -= 1;
    return changed(text.slice(0, start) + text.slice(end));
  }

  function updateNodePositions(source, updates, options = {}) {
    const text = String(source || "");
    const layoutScene = options.layoutScene || null;
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord;
    const ranges = new Map(scanBlockRanges(text).map((block) => [block.id, block]));
    const replacements = [];
    (updates || []).forEach((update) => {
      const objectId = update.objectId || update.id || update.node?.id;
      const x = Number(update.x);
      const y = Number(update.y);
      if (!objectId || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const range = ranges.get(objectId);
      if (!range) return;
      const node = update.node || layoutScene?.nodes?.find((item) => item.id === objectId) || { id: objectId };
      const header = text.slice(range.headerStart, range.headerEnd);
      const nextHeader = rewritePosition(header, node, x, y, { roundCoord });
      if (nextHeader === header) return;
      replacements.push({
        start: range.headerStart,
        end: range.headerEnd,
        text: nextHeader,
      });
    });
    if (!replacements.length) return unchanged(text);
    replacements.sort((a, b) => b.start - a.start);
    let next = text;
    replacements.forEach((replacement) => {
      next = `${next.slice(0, replacement.start)}${replacement.text}${next.slice(replacement.end)}`;
    });
    return next === text ? unchanged(text) : changed(next);
  }

  function rewritePosition(header, node, x, y, options = {}) {
    const roundCoord = typeof options.roundCoord === "function" ? options.roundCoord : defaultRoundCoord;
    const stableHeader = ensureBlockHeaderId(header, node?.id);
    const nextAt = `at(${roundCoord(x)},${roundCoord(y)})`;
    if (/at\([^)]*\)/.test(stableHeader)) return stableHeader.replace(/at\([^)]*\)/, nextAt);
    if (/anchor\([^)]*\)/.test(stableHeader)) return stableHeader.replace(/anchor\([^)]*\)/, nextAt);
    return `${stableHeader} ${nextAt}`;
  }

  function blockIdFromSource(blockSource) {
    const text = String(blockSource || "").trim();
    if (!text) return "";
    const firstLine = text.split("\n", 1)[0] || "";
    const parsed = explicitBlockIdFromHeader(firstLine);
    if (parsed) return parsed;
    try {
      return parse(text).blocks[0]?.id || "";
    } catch {
      return "";
    }
  }

  function unchanged(source) {
    return { source: String(source || ""), changed: false };
  }

  function changed(source) {
    return { source, changed: true };
  }

  function defaultRoundCoord(value) {
    return Math.round(Number(value));
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  return {
    parse,
    parseBlockHeader,
    blocksWithStableIds,
    assignStableBlockIds,
    explicitBlockIdFromHeader,
    rewriteHeaderPointRefs,
    scanBlockRanges,
    getBlockRangeById,
    ensureBlockHeaderId,
    replaceBlockHeader,
    replaceBlockContent,
    setHeaderCall,
    setHeaderKey,
    setHeaderKeyInLine,
    removeBlock,
    updateNodePositions,
    rewritePosition,
    blockIdFromSource,
  };
});
