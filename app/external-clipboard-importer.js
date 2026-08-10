(function initExternalClipboardImporterModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCExternalClipboardImporter = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createExternalClipboardImporterModule() {
  const NOTE_COLORS = ["#F2D98A", "#B7D59B", "#AECBE6", "#C7ACE6", "#E8B1C6"];
  const GOOGLE_COMPACT_TYPE = "application/x-vnd.google-spreadsheet-compact-table+json";
  const GOOGLE_GRID_TYPE = "application/x-vnd.google-docs-embedded-grid_range_clip+wrapped";

  function detectExternalClipboard(payload = {}) {
    const html = String(payload.html || payload.textHtml || textByType(payload, "text/html") || "");
    const plainText = String(payload.plainText || payload.text || textByType(payload, "text/plain") || "");
    const types = normalizedTypes(payload);
    if (hasMiroMetadata(html)) return "miro";
    if (hasFigJamMetadata(html)) return "figjam";
    if (types.includes(GOOGLE_COMPACT_TYPE) || types.includes(GOOGLE_GRID_TYPE) || /google-sheets-html-origin/i.test(html)) return "google-sheets";
    if (parseClipboardHtmlTable(html)) return "spreadsheet";
    if (looksLikeTelegramHtml(html, plainText)) return "telegram";
    return "";
  }

  function importExternalClipboard(payload = {}, options = {}) {
    const source = detectExternalClipboard(payload);
    if (!source) return null;
    if (source === "miro") return importMiro(payload, options);
    if (source === "figjam") return importFigJam(payload, options);
    if (source === "google-sheets") return importSpreadsheet(payload, { ...options, source: "google-sheets" });
    if (source === "spreadsheet") return importSpreadsheet(payload, { ...options, source: "spreadsheet" });
    if (source === "telegram") return importTelegram(payload, options);
    return null;
  }

  function importMiro(payload = {}, options = {}) {
    const html = clipboardHtml(payload);
    const plainText = clipboardText(payload);
    const metadata = {
      miroDataV1: extractDelimitedBase64(html, "miro-data-v1"),
    };
    const matrix = parseClipboardHtmlTable(html) || parseDelimitedPlainText(plainText);
    const blocks = [];
    let cursorY = 0;
    if (matrix) {
      blocks.push(tableBlock("external-table-1", matrix, 0, cursorY, { title: "Miro table" }));
      cursorY += tableHeight(matrix) + 28;
    }
    const noteTexts = looseHtmlTexts(html, { exclude: matrix }).concat(fallbackLoosePlainTexts(plainText, matrix));
    uniqueTexts(noteTexts)
      .slice(0, options.maxNotes || 12)
      .forEach((text, index) => {
        const column = index % 4;
        const row = Math.floor(index / 4);
        blocks.push(noteBlock(`external-note-${index + 1}`, text, column * 250, cursorY + row * 180, NOTE_COLORS[index % NOTE_COLORS.length]));
      });
    return importResult("miro", blocks, metadata);
  }

  function importFigJam(payload = {}, options = {}) {
    const html = clipboardHtml(payload);
    const plainText = clipboardText(payload);
    const figmeta = decodeJsonBase64(extractDelimitedBase64(html, "figmeta"));
    const figmaBuffer = extractDelimitedBase64(html, "figma");
    const metadata = {
      figmeta: figmeta || {},
      figmaBufferHeader: decodedAsciiPrefix(figmaBuffer, 16),
      figmaBufferBase64: figmaBuffer,
    };
    const lines = plainTextLines(plainText).slice(0, options.maxNotes || 14);
    const blocks = [
      frameBlock("external-figjam-scene", "FigJam scene", 0, 0, 760, Math.max(300, 120 + Math.ceil(lines.length / 3) * 170)),
    ];
    lines.forEach((text, index) => {
      const column = index % 3;
      const row = Math.floor(index / 3);
      blocks.push(noteBlock(`external-figjam-note-${index + 1}`, text, 36 + column * 230, 78 + row * 160, NOTE_COLORS[index % NOTE_COLORS.length]));
    });
    if (!lines.length) {
      blocks.push(noteBlock("external-figjam-missing", "FigJam scene payload preserved. Visible text was not exposed by the clipboard.", 36, 78, "#F2D98A"));
    }
    return importResult("figjam", blocks, metadata);
  }

  function importSpreadsheet(payload = {}, options = {}) {
    const source = options.source || "spreadsheet";
    const matrix = matrixFromGooglePayload(payload) || parseClipboardHtmlTable(clipboardHtml(payload)) || parseDelimitedPlainText(clipboardText(payload));
    if (!matrix) return null;
    return importResult(source, [tableBlock("external-table-1", matrix, 0, 0, { title: source === "google-sheets" ? "Google Sheets" : "Spreadsheet" })], {
      types: normalizedTypes(payload),
    });
  }

  function importTelegram(payload = {}, options = {}) {
    const html = clipboardHtml(payload);
    const plainText = clipboardText(payload);
    const blocks = [];
    const richText = telegramHtmlToMarkdown(html) || plainText;
    if (richText.trim()) blocks.push(textBlock("external-telegram-message", richText.trim(), 0, 0));
    const tableMatrix = telegramTableMatrix(plainText);
    if (tableMatrix) blocks.push(tableBlock("external-telegram-table", tableMatrix, 0, 180, { title: "Telegram table" }));
    return importResult("telegram", blocks, { types: normalizedTypes(payload) });
  }

  function importResult(source, blocks, metadata = {}) {
    const sourceText = blocks.filter(Boolean).join("\n\n");
    if (!sourceText.trim()) return null;
    return {
      source,
      sourceText,
      metadata,
      warnings: [],
    };
  }

  function tableBlock(id, matrix, x, y, options = {}) {
    const normalized = normalizeMatrix(matrix);
    const rows = normalized.length;
    const cols = Math.max(1, ...normalized.map((row) => row.length));
    const width = Math.min(960, Math.max(360, cols * 150));
    const height = Math.min(680, Math.max(160, rows * 42 + 28));
    const title = options.title ? ` title="${escapeHeader(options.title)}"` : "";
    return `:::table #${id} at(${x},${y}) size(${width},${height}) rows=${rows} cols=${cols} mode=plain${title}
${serializeCsv(normalized)}
:::`;
  }

  function noteBlock(id, text, x, y, color = "#F2D98A") {
    const safeText = markdownSafeText(text);
    const height = safeText.length > 120 ? 190 : 150;
    return `:::note #${id} at(${x},${y}) size(220,${height}) color=${color}
${safeText}
:::`;
  }

  function textBlock(id, text, x, y) {
    const safeText = markdownSafeText(text);
    const height = Math.min(420, Math.max(140, safeText.split("\n").length * 26 + 70));
    return `:::text #${id} at(${x},${y}) size(520,${height}) font=inter fontSize=22 weight=400 align=left
${safeText}
:::`;
  }

  function frameBlock(id, title, x, y, width, height) {
    return `:::frame #${id} at(${x},${y}) size(${width},${height})
${markdownSafeText(title)}
:::`;
  }

  function clipboardHtml(payload = {}) {
    return String(payload.html || payload.textHtml || textByType(payload, "text/html") || "");
  }

  function clipboardText(payload = {}) {
    return String(payload.plainText || payload.text || textByType(payload, "text/plain") || "");
  }

  function textByType(payload = {}, type) {
    return payload.textByType?.[type] || "";
  }

  function normalizedTypes(payload = {}) {
    const types = new Set(Array.isArray(payload.types) ? payload.types : []);
    Object.keys(payload.textByType || {}).forEach((type) => types.add(type));
    return [...types].map((type) => String(type || ""));
  }

  function hasMiroMetadata(html) {
    return /miro-data-v1/i.test(String(html || ""));
  }

  function hasFigJamMetadata(html) {
    return /\(figmeta\)|\(figma\)|data-metadata=|data-buffer=/i.test(String(html || ""));
  }

  function looksLikeTelegramHtml(html, plainText = "") {
    const raw = String(html || "");
    if (!raw || /<table[\s>]/i.test(raw) || hasMiroMetadata(raw) || hasFigJamMetadata(raw)) return false;
    if (!/(<br\s*\/?>|<pre[\s>]|<code[\s>]|<b[\s>]|<i[\s>]|<!--EndFragment-->)/i.test(raw)) return false;
    const text = String(plainText || "");
    return !text || text.split(/\r?\n/).length >= 2;
  }

  function parseClipboardHtmlTable(html) {
    const raw = String(html || "");
    if (!/<table[\s>]/i.test(raw)) return null;
    const tableMatch = raw.match(/<table\b[\s\S]*?<\/table>/i);
    const tableHtml = tableMatch ? tableMatch[0] : raw;
    const rows = [];
    const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let rowMatch;
    while ((rowMatch = rowRegex.exec(tableHtml))) {
      const row = [];
      const cellRegex = /<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
      let cellMatch;
      while ((cellMatch = cellRegex.exec(rowMatch[1]))) {
        const span = htmlAttributeInteger(cellMatch[2], "colspan") || 1;
        const value = htmlCellText(cellMatch[3]);
        for (let index = 0; index < span; index += 1) row.push(value);
      }
      if (row.length) rows.push(row);
    }
    return rows.length ? rows : null;
  }

  function htmlAttributeInteger(attrs, name) {
    const match = String(attrs || "").match(new RegExp(`${name}\\s*=\\s*["']?([0-9]+)`, "i"));
    const value = match ? Number(match[1]) : 0;
    return Number.isFinite(value) && value > 0 ? Math.min(100, Math.floor(value)) : 0;
  }

  function htmlCellText(html) {
    return decodeHtmlEntities(
      String(html || "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>\s*<p\b[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .trim(),
    );
  }

  function parseDelimitedPlainText(text) {
    const raw = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    if (!raw.trim()) return null;
    const delimiter = raw.includes("\t") ? "\t" : raw.includes(",") ? "," : "";
    if (!delimiter) return null;
    const matrix = parseDelimitedText(raw, delimiter).filter((row) => row.some((cell) => String(cell || "").trim()));
    return matrix.length ? matrix : null;
  }

  function parseDelimitedText(text, delimiter = "\t") {
    const rows = [[]];
    let field = "";
    let inQuotes = false;
    const raw = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    for (let index = 0; index < raw.length; index += 1) {
      const char = raw[index];
      if (char === '"') {
        if (inQuotes && raw[index + 1] === '"') {
          field += '"';
          index += 1;
        } else if (inQuotes) {
          inQuotes = false;
        } else if (!field) {
          inQuotes = true;
        } else {
          field += char;
        }
      } else if (!inQuotes && char === delimiter) {
        rows[rows.length - 1].push(field);
        field = "";
      } else if (!inQuotes && char === "\n") {
        rows[rows.length - 1].push(field);
        rows.push([]);
        field = "";
      } else {
        field += char;
      }
    }
    rows[rows.length - 1].push(field);
    if (raw.endsWith("\n") && rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "") rows.pop();
    return rows;
  }

  function matrixFromGooglePayload(payload = {}) {
    const compact = textByType(payload, GOOGLE_COMPACT_TYPE);
    const compactMatrix = matrixFromLooseJson(compact);
    if (compactMatrix) return compactMatrix;
    const wrapped = parseJson(textByType(payload, GOOGLE_GRID_TYPE));
    if (wrapped?.grh) return parseClipboardHtmlTable(wrapped.grh);
    return null;
  }

  function matrixFromLooseJson(value) {
    const parsed = parseJson(value);
    if (!parsed) return null;
    const candidate = findRectangularPrimitiveMatrix(parsed);
    return candidate && candidate.length >= 2 ? candidate.map((row) => row.map((cell) => String(cell ?? ""))) : null;
  }

  function findRectangularPrimitiveMatrix(value, depth = 0) {
    if (depth > 5 || value === null || value === undefined) return null;
    if (Array.isArray(value)) {
      if (
        value.length >= 2 &&
        value.every((row) => Array.isArray(row) && row.length >= 2 && row.every((cell) => ["string", "number", "boolean"].includes(typeof cell) || cell === null))
      ) {
        return value;
      }
      for (const item of value) {
        const found = findRectangularPrimitiveMatrix(item, depth + 1);
        if (found) return found;
      }
    } else if (typeof value === "object") {
      for (const item of Object.values(value)) {
        const found = findRectangularPrimitiveMatrix(item, depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  function telegramHtmlToMarkdown(html) {
    const body = String(html || "").match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || String(html || "");
    if (!body.trim()) return "";
    return decodeHtmlEntities(body
      .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_match, code) => `\n\`\`\`\n${stripHtml(code).trim()}\n\`\`\`\n`)
      .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_match, code) => `\`${stripHtml(code).trim()}\``)
      .replace(/<b\b[^>]*>([\s\S]*?)<\/b>/gi, "**$1**")
      .replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>/gi, "**$1**")
      .replace(/<i\b[^>]*>([\s\S]*?)<\/i>/gi, "*$1*")
      .replace(/<em\b[^>]*>([\s\S]*?)<\/em>/gi, "*$1*")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<!--EndFragment-->/gi, "")
      .replace(/<[^>]+>/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim());
  }

  function telegramTableMatrix(plainText) {
    const rows = String(plainText || "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .split("\n")
      .filter((line) => line.includes("\t"))
      .map((line) => line.split("\t").map((cell) => cell.trim()));
    return rows.length >= 2 ? rows : null;
  }

  function looseHtmlTexts(html, options = {}) {
    const withoutTables = String(html || "").replace(/<table\b[\s\S]*?<\/table>/gi, " ");
    const texts = [];
    const divRegex = /<div\b[^>]*>([\s\S]*?)<\/div>/gi;
    let match;
    while ((match = divRegex.exec(withoutTables))) {
      const text = stripHtml(match[1]).trim();
      if (usableLooseText(text, options.exclude)) texts.push(text);
    }
    return texts;
  }

  function fallbackLoosePlainTexts(text, matrix) {
    const tableTexts = new Set((matrix || []).flat().map((cell) => normalizedText(cell)));
    return plainTextLines(text).filter((line) => !tableTexts.has(normalizedText(line)) && line.length <= 160);
  }

  function usableLooseText(text, matrix) {
    const clean = normalizedText(text);
    if (!clean || clean.length > 180) return false;
    const tableTexts = new Set((matrix || []).flat().map((cell) => normalizedText(cell)));
    return !tableTexts.has(clean);
  }

  function uniqueTexts(items) {
    const seen = new Set();
    return (items || []).filter((item) => {
      const key = normalizedText(item);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function plainTextLines(text) {
    return String(text || "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function normalizeMatrix(matrix) {
    const rows = Array.isArray(matrix) ? matrix : [];
    const width = Math.max(1, ...rows.map((row) => Array.isArray(row) ? row.length : 1));
    return rows.map((row) => {
      const next = (Array.isArray(row) ? row : [row]).map((cell) => String(cell ?? ""));
      while (next.length < width) next.push("");
      return next;
    });
  }

  function tableHeight(matrix) {
    return Math.min(680, Math.max(160, normalizeMatrix(matrix).length * 42 + 28));
  }

  function serializeCsv(matrix) {
    return normalizeMatrix(matrix).map((row) => row.map(csvCell).join(",")).join("\n");
  }

  function csvCell(value) {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) || /^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function extractDelimitedBase64(html, token) {
    const pattern = new RegExp(`\\(${escapeRegExp(token)}\\)([A-Za-z0-9+/=_-]+)\\(\\/${escapeRegExp(token)}\\)`, "i");
    const decodedHtml = decodeHtmlEntities(String(html || ""));
    const match = decodedHtml.match(pattern);
    return match ? match[1] : "";
  }

  function decodeJsonBase64(value) {
    const text = decodeBase64Text(value);
    return parseJson(text);
  }

  function decodedAsciiPrefix(value, length = 32) {
    const text = decodeBase64Text(value);
    return text ? text.slice(0, length).replace(/\0/g, "\\0") : "";
  }

  function decodeBase64Text(value) {
    const raw = String(value || "");
    if (!raw) return "";
    try {
      if (typeof Buffer !== "undefined") return Buffer.from(raw, "base64").toString("utf8");
      const binary = atob(raw);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      if (typeof TextDecoder !== "undefined") return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      return binary;
    } catch {
      return "";
    }
  }

  function parseJson(value) {
    const raw = String(value || "").trim();
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function stripHtml(html) {
    return decodeHtmlEntities(String(html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""));
  }

  function decodeHtmlEntities(value) {
    const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
    return String(value || "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
      const key = String(entity || "").toLowerCase();
      if (key[0] === "#") {
        const code = key[1] === "x" ? Number.parseInt(key.slice(2), 16) : Number.parseInt(key.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return Object.prototype.hasOwnProperty.call(named, key) ? named[key] : match;
    });
  }

  function markdownSafeText(value) {
    return String(value ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  }

  function normalizedText(value) {
    return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function escapeHeader(value) {
    return String(value ?? "").replace(/"/g, "&quot;");
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  return {
    detectExternalClipboard,
    importExternalClipboard,
    parseClipboardHtmlTable,
    parseDelimitedPlainText,
    telegramHtmlToMarkdown,
    matrixFromGooglePayload,
  };
});
