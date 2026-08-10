(function initTableClipboardModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableClipboard = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableClipboardModule() {
  function parseClipboardTable(text) {
    return parseClipboardPlainTableText(text);
  }

  function parseClipboardTablePayload(payload = {}) {
    const htmlMatrix = parseClipboardHtmlTable(payload.html || payload.textHtml || "");
    if (htmlMatrix) return htmlMatrix;
    return parseClipboardPlainTableText(payload.plainText ?? payload.text ?? "");
  }

  function parseClipboardPlainTableText(text) {
    const raw = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    if (!raw.trim()) return null;
    if (raw.includes("\t")) return parseDelimitedClipboardText(raw, "\t");
    if (raw.includes(",")) return parseDelimitedClipboardText(raw, ",");
    if (raw.includes("\n")) {
      return raw
        .split("\n")
        .filter((line, index, list) => line.length || index < list.length - 1)
        .map((line) => [line]);
    }
    return [[raw.trim()]];
  }

  function parseDelimitedClipboardText(text, delimiter = "\t") {
    const raw = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const rows = [[]];
    let field = "";
    let inQuotes = false;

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
    if (raw.endsWith("\n") && rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === "") {
      rows.pop();
    }
    return rows.map((row) => row.map((cell) => String(cell ?? "")));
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
        const value = clipboardHtmlCellText(cellMatch[3]);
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

  function clipboardHtmlCellText(html) {
    return decodeClipboardHtmlEntities(
      String(html || "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>\s*<p\b[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .trim(),
    );
  }

  function decodeClipboardHtmlEntities(value) {
    const named = {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
      nbsp: " ",
    };
    return String(value || "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
      const key = String(entity || "").toLowerCase();
      if (key[0] === "#") {
        const code = key[1] === "x" ? Number.parseInt(key.slice(2), 16) : Number.parseInt(key.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return Object.prototype.hasOwnProperty.call(named, key) ? named[key] : match;
    });
  }

  function tableMatrixToTsv(matrix) {
    return (matrix || [])
      .map((row) =>
        (row || [])
          .map((cell) => {
            const text = String(cell ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
            return /["\t\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
          })
          .join("\t"),
      )
      .join("\n");
  }

  function tableMatrixToHtml(matrix) {
    const rows = (matrix || [])
      .map((row) => `<tr>${(row || []).map((cell) => `<td>${escapeHtml(String(cell ?? "")).replace(/\n/g, "<br>")}</td>`).join("")}</tr>`)
      .join("");
    return `<table><tbody>${rows}</tbody></table>`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return {
    parseClipboardTable,
    parseClipboardTablePayload,
    parseClipboardPlainTableText,
    parseDelimitedClipboardText,
    parseClipboardHtmlTable,
    htmlAttributeInteger,
    clipboardHtmlCellText,
    decodeClipboardHtmlEntities,
    tableMatrixToTsv,
    tableMatrixToHtml,
  };
});
