(function initTomcFileFormatModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCFileFormat = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTomcFileFormatModule() {
  const extension = ".tomc";
  const contentType = "text/vnd.tomc;charset=utf-8";
  const defaultTomcVersion = "0.1";
  const defaultTitle = "Untitled board";
  const tomcKind = "board";
  const sourceEncoding = "utf-8";
  const frontmatterPattern = /^---\n([\s\S]*?)\n---\n?/;
  const controlCharacterPattern = /[\x00-\x08\x0b\x0c\x0e-\x1f]/;

  function normalizeText(source) {
    return String(source || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  }

  function frontmatterFields(source) {
    const text = normalizeText(source);
    const match = text.match(frontmatterPattern);
    if (!match) return {};
    return match[1].split("\n").reduce((fields, line) => {
      const field = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (field) fields[field[1]] = field[2].trim();
      return fields;
    }, {});
  }

  function quoteManifestValue(value) {
    const clean = String(value || defaultTitle).trim() || defaultTitle;
    return `"${clean.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }

  function unquoteManifestValue(value) {
    const text = String(value || "").trim();
    if (text.length < 2 || text[0] !== '"' || text[text.length - 1] !== '"') return text;
    const body = text.slice(1, -1);
    const result = [];
    let escaped = false;
    for (const char of body) {
      if (escaped) {
        result.push(char === '"' || char === "\\" ? char : char);
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else {
        result.push(char);
      }
    }
    if (escaped) result.push("\\");
    return result.join("");
  }

  function documentTitle(source, fallback = defaultTitle) {
    const title = unquoteManifestValue(frontmatterFields(source).title || "");
    return title || fallback;
  }

  function documentParts(source) {
    const text = normalizeText(source);
    const match = text.match(frontmatterPattern);
    const manifest = frontmatterFields(text);
    let body = match ? text.slice(match[0].length) : text;
    if (match && body.startsWith("\n")) body = body.slice(1);
    return {
      manifest,
      body,
      tomc: manifest.tomc || "",
      kind: unquoteManifestValue(manifest.kind || ""),
      title: documentTitle(text),
    };
  }

  function isTomcDocument(source) {
    return Boolean(frontmatterFields(source).tomc);
  }

  function isTomcFileName(name) {
    return String(name || "").toLowerCase().endsWith(extension);
  }

  function isSupportedSourceFileName(name) {
    return isTomcFileName(name);
  }

  function requiredManifestFields(existingFields = {}, options = {}) {
    return [
      ["tomc", existingFields.tomc || "0.1"],
      ["kind", existingFields.kind || tomcKind],
      ["title", existingFields.title || quoteManifestValue(options.title || defaultTitle)],
      ["createdWith", existingFields.createdWith || "TOMC"],
      ["sourceEncoding", existingFields.sourceEncoding || sourceEncoding],
    ];
  }

  function hasRequiredManifestFields(existingFields) {
    return requiredManifestFields(existingFields).every(([key]) =>
      Object.prototype.hasOwnProperty.call(existingFields, key)
    );
  }

  function repairedManifestLines(existingBody, required) {
    const requiredKeys = new Set(required.map(([key]) => key));
    const preserved = existingBody.split("\n").filter((line) => {
      const field = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      return !field || !requiredKeys.has(field[1]);
    });
    return required.map(([key, value]) => `${key}: ${value}`).concat(preserved);
  }

  function ensureTomcDocument(source, options = {}) {
    const text = normalizeText(source);
    const existingFields = frontmatterFields(text);
    const required = requiredManifestFields(existingFields, options);
    const match = text.match(frontmatterPattern);
    if (match && isTomcDocument(text) && hasRequiredManifestFields(existingFields)) return text;
    if (!match) {
      return `---\n${required.map(([key, value]) => `${key}: ${value}`).join("\n")}\n---\n\n${text}`;
    }
    return `---\n${repairedManifestLines(match[1], required).join("\n")}\n---\n${text.slice(match[0].length)}`;
  }

  function formatIssue(code, message, severity = "error") {
    return { code, message, severity };
  }

  function validationResult(ok, version, kind, errors, warnings) {
    return {
      ok: Boolean(ok),
      version: version || "",
      kind: kind || "",
      errors,
      warnings,
      errorCount: errors.length,
      warningCount: warnings.length,
    };
  }

  function validateTomcDocument(source) {
    const text = normalizeText(source);
    const fields = frontmatterFields(text);
    const errors = [];
    const warnings = [];

    if (controlCharacterPattern.test(text)) {
      errors.push(formatIssue("binary-content", "TOMC source must stay UTF-8 plain text without binary control characters."));
    }

    const version = String(fields.tomc || "").trim();
    if (!version) {
      errors.push(formatIssue("missing-tomc-manifest", "TOMC source must include a tomc manifest field."));
      return validationResult(false, version, "", errors, warnings);
    }
    if (version !== defaultTomcVersion) {
      errors.push(formatIssue("unsupported-tomc-version", `TOMC version ${version} is not supported by this build.`));
    }

    const kind = unquoteManifestValue(fields.kind || "");
    if (kind !== tomcKind) {
      errors.push(formatIssue("unsupported-tomc-kind", "TOMC source must declare kind: board."));
    }

    const title = unquoteManifestValue(fields.title || "");
    if (!title) {
      errors.push(formatIssue("missing-title", "TOMC source must include a readable title."));
    }

    const encoding = unquoteManifestValue(fields.sourceEncoding || "");
    if (encoding && encoding.toLowerCase() !== sourceEncoding) {
      errors.push(formatIssue("unsupported-source-encoding", "TOMC sourceEncoding must be utf-8."));
    } else if (!encoding) {
      warnings.push(formatIssue("missing-source-encoding", "TOMC source should declare sourceEncoding: utf-8.", "warning"));
    }

    return validationResult(errors.length === 0, version, kind, errors, warnings);
  }

  function exportFileName(name) {
    const clean = String(name || "board")
      .trim()
      .toLowerCase()
      .replace(/['"]/g, "")
      .replace(/\.(board\.md|tomc|toms|md|markdown)$/i, "")
      .replace(/[^a-z0-9\u0430-\u044f\u0451._-]+/gi, "-")
      .replace(/-+/g, "-")
      .replace(/^[._-]+|[._-]+$/g, "");
    return `${clean || "board"}${extension}`;
  }

  function boardTitleFromFileName(name) {
    const rawName = String(name || "").trim();
    const lower = rawName.toLowerCase();
    let title = rawName;
    if (lower.endsWith(extension)) {
      title = rawName.slice(0, -extension.length);
    }
    return title.trim() || "Imported board";
  }

  function sidecarDirName(name) {
    const rawName = String(name || "").replace(/\\/g, "/").replace(/\/+$/g, "").split("/").pop() || "";
    const lower = rawName.toLowerCase();
    let stem = rawName;
    if (lower.endsWith(extension)) {
      stem = rawName.slice(0, -extension.length);
    } else if (rawName.includes(".")) {
      stem = rawName.slice(0, rawName.lastIndexOf("."));
    }
    return `${stem || "board"}.tomc-assets`;
  }

  function contentTypeForFileName(name) {
    if (isTomcFileName(name)) return contentType;
    return "";
  }

  return {
    extension,
    contentType,
    normalizeText,
    frontmatterFields,
    documentParts,
    documentTitle,
    isTomcDocument,
    isTomcFileName,
    isSupportedSourceFileName,
    ensureTomcDocument,
    validateTomcDocument,
    exportFileName,
    boardTitleFromFileName,
    sidecarDirName,
    contentTypeForFileName,
  };
});
