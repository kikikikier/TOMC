(function initShareDialogPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCShareDialogPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createShareDialogPolicyModule() {
  function createShareDialogPolicy() {
    return {
      accessToken,
      accessLinkUrl,
      isModeAvailable,
      matchesToken,
      normalizeMode,
      describeState,
      copyStatus,
    };
  }

  function normalizedMode(mode = "view") {
    return mode === "edit" ? "edit" : "view";
  }

  function accessToken(project, mode = "view") {
    if (!project) return "";
    const selectedMode = normalizedMode(mode);
    const access = project.access && typeof project.access === "object" ? project.access : {};
    if (selectedMode === "edit") return access.edit || (project.accessRole === "editor" ? project.shareId : "");
    if (access.view) return access.view;
    if (project.public && project.accessRole === "editor") return "";
    return project.shareId || "";
  }

  function accessLinkUrl(input = {}) {
    const projectId = input.projectId || input.project?.id || "";
    if (!projectId) return "";
    const origin = input.origin || "";
    const pathname = input.pathname || "/";
    if (!origin) return "";
    const url = new URL(origin + pathname);
    const token = accessToken(input.project, input.mode);
    if (token) url.searchParams.set("board", token);
    else url.searchParams.set("project", projectId);
    return url.toString();
  }

  function isModeAvailable(input = {}) {
    const project = input.project;
    const mode = normalizedMode(input.mode);
    if (!project) return false;
    if (mode === "edit" && (project.template || input.boardReadOnly)) return false;
    return Boolean(accessToken(project, mode));
  }

  function matchesToken(project, token = "") {
    const normalizedToken = String(token || "").trim();
    if (!project || !normalizedToken) return false;
    return (
      project.shareId === normalizedToken
      || accessToken(project, "view") === normalizedToken
      || accessToken(project, "edit") === normalizedToken
    );
  }

  function normalizeMode(input = {}) {
    const requestedMode = normalizedMode(input.requestedMode);
    if (isModeAvailable({ ...input, mode: requestedMode })) return requestedMode;
    if (isModeAvailable({ ...input, mode: "view" })) return "view";
    if (isModeAvailable({ ...input, mode: "edit" })) return "edit";
    return requestedMode;
  }

  function describeState(input = {}) {
    const project = input.project || null;
    const mode = normalizeMode(input);
    const projectId = project?.id || input.projectId || "";
    const canView = isModeAvailable({ ...input, project, mode: "view" });
    const canEdit = isModeAvailable({ ...input, project, mode: "edit" });
    return {
      projectId,
      boardName: project?.name || projectId || "Board",
      mode,
      canView,
      canEdit,
      link: accessLinkUrl({
        project,
        projectId,
        mode,
        origin: input.origin,
        pathname: input.pathname,
      }),
      message: mode === "edit" ? "Can edit" : "Can view",
    };
  }

  function copyStatus(mode = "view") {
    return normalizedMode(mode) === "edit" ? "Edit link copied" : "View link copied";
  }

  return {
    createShareDialogPolicy,
    accessToken,
    accessLinkUrl,
    isModeAvailable,
    matchesToken,
    normalizeMode,
    describeState,
    copyStatus,
  };
});
