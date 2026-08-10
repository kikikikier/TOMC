(function initBoardLinkStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCBoardLinkState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createBoardLinkStateModule() {
  const BOARD_LINK_TRIGGER = "<<board:";
  const BOARD_LINK_CLOSE = ">>";
  const TARGET_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

  function boardLinkToken(target) {
    const normalized = normalizeBoardLinkTarget(target);
    return normalized ? `${BOARD_LINK_TRIGGER}${normalized}${BOARD_LINK_CLOSE}` : "";
  }

  function normalizeBoardLinkTarget(value) {
    const target = String(value || "").trim();
    return TARGET_PATTERN.test(target) ? target : "";
  }

  function findBoardLinkTokens(value, options = {}) {
    const source = String(value || "");
    const sourceEscaped = Boolean(options.sourceEscaped);
    const pattern = sourceEscaped
      ? /&lt;&lt;board:([^&|<>\s]+)(?:\|([^&<>]*?))?&gt;&gt;/g
      : /<<board:([^>|<\s]+)(?:\|([^<>]*?))?>>/g;
    const tokens = [];
    let match = pattern.exec(source);
    while (match) {
      const target = normalizeBoardLinkTarget(unescapeInlineTokenText(match[1]));
      if (target) {
        tokens.push({
          start: match.index,
          end: match.index + match[0].length,
          raw: match[0],
          target,
          label: unescapeInlineTokenText(match[2] || ""),
        });
      }
      match = pattern.exec(source);
    }
    return tokens;
  }

  function boardLinkTriggerAt(value, caretIndex = String(value || "").length) {
    const source = String(value || "");
    const end = clampCaret(caretIndex, source.length);
    const before = source.slice(0, end);
    const triggerStart = before.lastIndexOf(BOARD_LINK_TRIGGER);
    if (triggerStart < 0) return null;
    const closedAfterTrigger = before.lastIndexOf(BOARD_LINK_CLOSE) > triggerStart;
    if (closedAfterTrigger) return null;
    const query = before.slice(triggerStart + BOARD_LINK_TRIGGER.length);
    if (/[\n\r<>]/.test(query)) return null;
    if (query.includes(" ")) return null;
    return {
      start: triggerStart,
      end,
      query,
    };
  }

  function groupBoardSuggestions(input = {}) {
    const query = String(input.query || "").trim().toLowerCase();
    const projects = workspaceBoardProjects(input.projects);
    const folders = knownFolders(input.folders);
    const folderById = new Map(folders.map((folder) => [folder.id, folder]));
    const byFolder = new Map();
    projects.forEach((project) => {
      const folderId = project.folderId || "workspace";
      const folder = folderById.get(folderId) || { id: folderId, name: folderId === "workspace" ? "Workspace" : folderId };
      const haystack = `${project.name || ""} ${project.id || ""} ${folder.name || ""}`.toLowerCase();
      if (query && !haystack.includes(query)) return;
      if (!byFolder.has(folder.id)) byFolder.set(folder.id, { folder, projects: [] });
      byFolder.get(folder.id).projects.push(project);
    });
    return [...byFolder.values()]
      .map((group) => ({
        folder: group.folder,
        projects: group.projects.slice().sort(projectSort),
      }))
      .sort((a, b) => folderSort(a.folder, b.folder));
  }

  function resolveBoardLinkTarget(target, projects = []) {
    const normalized = normalizeBoardLinkTarget(target);
    if (!normalized) return null;
    return workspaceBoardProjects(projects).find((project) => project.id === normalized) || null;
  }

  function boardLinkUrl(target) {
    const normalized = normalizeBoardLinkTarget(target);
    return normalized ? `?project=${encodeURIComponent(normalized)}` : "";
  }

  function renderBoardLinksInlineHtml(value, options = {}) {
    const source = String(value || "");
    const sourceEscaped = Boolean(options.sourceEscaped);
    const escapeHtml = typeof options.escapeHtml === "function" ? options.escapeHtml : defaultEscapeHtml;
    const escapeAttr = typeof options.escapeAttr === "function" ? options.escapeAttr : defaultEscapeAttr;
    const projects = Array.isArray(options.projects) ? options.projects : [];
    const folders = Array.isArray(options.folders) ? options.folders : [];
    const tokens = findBoardLinkTokens(source, { sourceEscaped });
    if (!tokens.length) return sourceEscaped ? source : escapeHtml(source);
    let html = "";
    let cursor = 0;
    tokens.forEach((token) => {
      const chunk = source.slice(cursor, token.start);
      html += sourceEscaped ? chunk : escapeHtml(chunk);
      html += boardLinkHtml(token, { projects, folders, escapeHtml, escapeAttr });
      cursor = token.end;
    });
    const tail = source.slice(cursor);
    html += sourceEscaped ? tail : escapeHtml(tail);
    return html;
  }

  function boardLinkHtml(token, options = {}) {
    const escapeHtml = options.escapeHtml || defaultEscapeHtml;
    const escapeAttr = options.escapeAttr || defaultEscapeAttr;
    const project = resolveBoardLinkTarget(token.target, options.projects);
    const target = normalizeBoardLinkTarget(token.target);
    const label = String(token.label || project?.name || target || "Missing board").trim();
    if (!project) {
      return `<span class="board-link missing-board-link" data-board-link-target="${escapeAttr(target)}" data-board-link-missing="true" title="Board is not in this workspace">${escapeHtml(label || target || "Missing board")}</span>`;
    }
    const folderName = folderNameForProject(project, options.folders);
    const title = `${project.name || project.id} - ${folderName}`;
    return `<a class="board-link" href="${escapeAttr(boardLinkUrl(project.id))}" data-board-link-target="${escapeAttr(project.id)}" title="${escapeAttr(title)}">${escapeHtml(label)}</a>`;
  }

  function workspaceBoardProjects(projects = []) {
    return (Array.isArray(projects) ? projects : [])
      .filter((project) => project && typeof project === "object")
      .filter((project) => project.id && !project.template)
      .map((project) => ({
        ...project,
        id: String(project.id),
        name: project.name || project.id,
        folderId: project.folderId || "workspace",
      }));
  }

  function knownFolders(folders = []) {
    const seen = new Set();
    const normalized = (Array.isArray(folders) ? folders : [])
      .filter((folder) => folder && typeof folder === "object")
      .map((folder) => ({
        ...folder,
        id: String(folder.id || "workspace"),
        name: folder.name || folder.id || "Workspace",
      }))
      .filter((folder) => {
        if (seen.has(folder.id)) return false;
        seen.add(folder.id);
        return true;
      });
    if (!seen.has("workspace")) normalized.unshift({ id: "workspace", name: "Workspace", system: true });
    return normalized;
  }

  function folderNameForProject(project, folders = []) {
    const folderId = project?.folderId || "workspace";
    const folder = knownFolders(folders).find((item) => item.id === folderId);
    return folder?.name || (folderId === "workspace" ? "Workspace" : folderId);
  }

  function projectSort(a, b) {
    return String(a.name || a.id || "").localeCompare(String(b.name || b.id || ""), undefined, { numeric: true, sensitivity: "base" });
  }

  function folderSort(a, b) {
    if (a.id === "workspace") return -1;
    if (b.id === "workspace") return 1;
    return String(a.name || a.id || "").localeCompare(String(b.name || b.id || ""), undefined, { numeric: true, sensitivity: "base" });
  }

  function unescapeInlineTokenText(value) {
    return String(value || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  function clampCaret(value, length) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return length;
    return Math.max(0, Math.min(length, Math.trunc(numeric)));
  }

  function defaultEscapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function defaultEscapeAttr(value) {
    return defaultEscapeHtml(value).replace(/'/g, "&#39;");
  }

  return {
    BOARD_LINK_TRIGGER,
    boardLinkToken,
    normalizeBoardLinkTarget,
    findBoardLinkTokens,
    boardLinkTriggerAt,
    groupBoardSuggestions,
    resolveBoardLinkTarget,
    boardLinkUrl,
    renderBoardLinksInlineHtml,
    workspaceBoardProjects,
    folderNameForProject,
  };
});
