(function initProjectLoadPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectLoadPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectLoadPolicyModule() {
  function createProjectLoadPolicy() {
    return {
      decideEntryRoute,
      privateIndexPath,
      privateProjectPath,
      publicProjectPath,
      chooseCurrentProjectId,
      normalizePrivateIndex,
      normalizePrivateProject,
      normalizePublicProject,
      decidePublicProjectLoadError,
    };
  }

  function decideEntryRoute(input = {}) {
    if (input.shareId) {
      return {
        action: "load-public-share",
        shareId: input.shareId,
      };
    }
    return { action: "load-private-index" };
  }

  function privateIndexPath() {
    return "/api/projects";
  }

  function privateProjectPath(id = "") {
    return `/api/projects/${encodeURIComponent(id)}`;
  }

  function publicProjectPath(shareId = "") {
    return `/api/public/projects/${encodeURIComponent(shareId)}`;
  }

  function chooseCurrentProjectId(input = {}) {
    const projects = Array.isArray(input.projects) ? input.projects : [];
    if (projects.some((project) => project?.id === input.requestedProjectId)) return input.requestedProjectId;
    return input.currentId || projects[0]?.id || null;
  }

  function normalizePrivateIndex(input = {}) {
    const index = input.index && typeof input.index === "object" ? input.index : {};
    const projects = Array.isArray(index.projects) ? index.projects : [];
    return {
      folders: Array.isArray(index.folders) ? index.folders : [],
      projects,
      currentProjectId: chooseCurrentProjectId({
        projects,
        requestedProjectId: input.requestedProjectId,
        currentId: index.currentId,
      }),
    };
  }

  function normalizePrivateProject(input = {}) {
    const project = input.project && typeof input.project === "object" ? input.project : {};
    const initialSource = project.source || input.sampleSource || "";
    const isTemplate = Boolean(project.template);
    return {
      project,
      currentProjectId: project.id || null,
      initialSource,
      remoteUpdatedAt: Number(project.updatedAt || 0),
      saveStatus: isTemplate ? "Template" : "Saved",
      shouldStartRealtime: Boolean(project.id && !isTemplate),
    };
  }

  function normalizePublicProject(input = {}) {
    const data = input.data && typeof input.data === "object" ? input.data : {};
    if (data.sessionExpired) return { action: "session-expired", sessionExpired: true };
    const project = data.project && typeof data.project === "object" ? data.project : {};
    const readOnly = Boolean(data.readOnly ?? project.readOnly);
    const access = project.access && typeof project.access === "object" ? project.access : undefined;
    const publicProject = {
      id: project.id,
      name: project.name || "Shared board",
      folderId: project.folderId || "public",
      shareId: project.shareId || input.shareId || "",
      template: Boolean(project.template),
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      preview: project.preview,
      public: true,
      access,
      accessRole: project.accessRole || data.accessRole || "",
    };
    return {
      action: "load-public-project",
      folders: [{ id: "public", name: "Shared board", system: true }],
      projects: [publicProject],
      project,
      currentProjectId: project.id || null,
      initialSource: project.source || input.sampleSource || "",
      remoteUpdatedAt: Number(project.updatedAt || 0),
      readOnly,
      saveStatus: readOnly ? "View only" : "Saved",
      shouldStartRealtime: Boolean(project.id && !project.template),
    };
  }

  function decidePublicProjectLoadError(input = {}) {
    const error = input.error && typeof input.error === "object" ? input.error : {};
    const payload = error.payload && typeof error.payload === "object" ? error.payload : {};
    if (error.sessionExpired || payload.sessionExpired) {
      return { action: "session-expired", sessionExpired: true };
    }
    return { action: "error" };
  }

  return {
    createProjectLoadPolicy,
    decideEntryRoute,
    privateIndexPath,
    privateProjectPath,
    publicProjectPath,
    chooseCurrentProjectId,
    normalizePrivateIndex,
    normalizePrivateProject,
    normalizePublicProject,
    decidePublicProjectLoadError,
  };
});
