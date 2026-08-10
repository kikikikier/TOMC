(function initProjectBrowserPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCProjectBrowserPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createProjectBrowserPolicyModule() {
  function createProjectBrowserPolicy(options = {}) {
    const sharePolicy = options.sharePolicy || null;
    return {
      currentActions: (input) => currentActions(input, sharePolicy),
      rowState: (input) => rowState(input, sharePolicy),
      canRunAction: (input) => canRunAction(input, sharePolicy),
      newProjectFolderId,
      folderName,
      orderedFolders,
      folderRows,
      visibleGroups,
      emptyState,
      formPlan,
      submitPlan,
    };
  }

  const NAME_MODES = new Set(["new-project", "new-folder", "rename-project", "rename-folder", "duplicate-project"]);
  const FOLDER_MODES = new Set(["new-project", "move-project", "duplicate-project"]);
  const DELETE_MODES = new Set(["delete-project", "delete-folder"]);
  const FORM_TITLES = {
    "new-project": "New board",
    "new-folder": "New folder",
    "rename-project": "Rename board",
    "rename-folder": "Rename folder",
    "move-project": "Move board",
    "duplicate-project": "Copy board",
    "delete-project": "Delete board",
    "delete-folder": "Delete folder",
  };

  function hasProjectApi(input = {}) {
    return Boolean(input.projectApiAvailable);
  }

  function hasBoards(input = {}) {
    return hasProjectApi(input) && Array.isArray(input.projects) && input.projects.length > 0;
  }

  function hasPrivateWorkspaceAccess(input = {}) {
    if (!hasProjectApi(input)) return false;
    if (!input.currentShareId) return true;
    return Boolean(input.accountAuthenticated);
  }

  function canMutateProject(project, input = {}) {
    return Boolean(
      hasProjectApi(input)
      && hasPrivateWorkspaceAccess(input)
      && project
      && !project.template
      && !input.boardReadOnly
      && !input.currentShareId
    );
  }

  function canDuplicateProject(project, input = {}) {
    return Boolean(hasBoards(input) && hasPrivateWorkspaceAccess(input) && project && !input.currentShareId);
  }

  function shareModeAvailable(sharePolicy, project, mode, input = {}) {
    if (!sharePolicy || !project) return false;
    return sharePolicy.isModeAvailable({ project, mode, boardReadOnly: Boolean(input.boardReadOnly) });
  }

  function actionsForProject(project, input = {}, sharePolicy = null) {
    return {
      open: Boolean(project),
      rename: canMutateProject(project, input),
      move: canMutateProject(project, input),
      delete: canMutateProject(project, input),
      duplicate: canDuplicateProject(project, input),
      copyViewLink: hasProjectApi(input) && shareModeAvailable(sharePolicy, project, "view", input),
      copyEditLink: hasProjectApi(input) && shareModeAvailable(sharePolicy, project, "edit", input),
    };
  }

  function currentActions(input = {}, sharePolicy = null) {
    const currentProject = input.currentProject || null;
    const projectActions = actionsForProject(currentProject, input, sharePolicy);
    return {
      rename: projectActions.rename,
      move: projectActions.move,
      delete: projectActions.delete,
      duplicate: projectActions.duplicate,
      copyViewLink: projectActions.copyViewLink,
      copyEditLink: projectActions.copyEditLink,
      newProject: hasPrivateWorkspaceAccess(input),
      newFolder: hasPrivateWorkspaceAccess(input),
    };
  }

  function rowState(input = {}, sharePolicy = null) {
    const project = input.project || null;
    const actions = actionsForProject(project, input, sharePolicy);
    return {
      draggable: actions.move,
      actions,
    };
  }

  function canRunAction(input = {}, sharePolicy = null) {
    const action = input.action || "";
    const actions = rowState(input, sharePolicy).actions;
    const actionMap = {
      open: actions.open,
      rename: actions.rename,
      move: actions.move,
      delete: actions.delete,
      copy: actions.duplicate,
      "copy-view-link": actions.copyViewLink,
      "copy-edit-link": actions.copyEditLink,
    };
    return Boolean(actionMap[action]);
  }

  function newProjectFolderId(input = {}) {
    const activeFolderId = input.activeFolderId || "";
    const folders = Array.isArray(input.folders) ? input.folders : [];
    const folder = folders.find((item) => item?.id === activeFolderId);
    if (!folder || folder.id === "templates" || activeFolderId === "all" || activeFolderId === "recent") {
      return input.fallbackFolderId || "workspace";
    }
    return folder.id;
  }

  function knownFolders(input = {}) {
    const folders = Array.isArray(input.folders) && input.folders.length
      ? input.folders
      : [{ id: "workspace", name: "Workspace", system: true }];
    return folders
      .filter((folder) => folder && typeof folder === "object")
      .map((folder) => ({ ...folder, id: folder.id || "workspace", name: folder.name || folder.id || "Workspace" }));
  }

  function orderedFolders(input = {}) {
    return knownFolders(input).slice().sort((a, b) => {
      if (a.id === "workspace") return -1;
      if (b.id === "workspace") return 1;
      if (a.id === "templates") return 1;
      if (b.id === "templates") return -1;
      return String(a.name || a.id).localeCompare(String(b.name || b.id));
    });
  }

  function projectFolderId(project) {
    return project?.folderId || "workspace";
  }

  function folderName(input = {}) {
    const project = input.project || {};
    const folderId = projectFolderId(project);
    const folder = knownFolders(input).find((item) => item.id === folderId);
    if (folder) return folder.name || folder.id;
    return folderId === "workspace" ? "Workspace" : folderId;
  }

  function projectSort(a, b) {
    return Number(b?.updatedAt || 0) - Number(a?.updatedAt || 0)
      || String(a?.name || a?.id || "").localeCompare(String(b?.name || b?.id || ""));
  }

  function recentProjects(input = {}) {
    const projects = Array.isArray(input.projects) ? input.projects : [];
    const ids = Array.isArray(input.recentProjectIds) ? input.recentProjectIds : [];
    const byId = new Map(projects.map((project) => [project.id, project]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }

  function projectMatchesQuery(project, input = {}) {
    const query = String(input.query || "").trim().toLowerCase();
    if (!query) return true;
    const haystack = `${project?.name || ""} ${project?.id || ""} ${folderName({ ...input, project })}`.toLowerCase();
    return haystack.includes(query);
  }

  function groupProjectsByFolder(input = {}) {
    const projects = Array.isArray(input.projects) ? input.projects : [];
    const byFolder = new Map();
    orderedFolders(input).forEach((folder) => byFolder.set(folder.id, { folder, projects: [] }));
    projects.forEach((project) => {
      const folderId = projectFolderId(project);
      if (!byFolder.has(folderId)) byFolder.set(folderId, { folder: { id: folderId, name: folderName({ ...input, project }) }, projects: [] });
      byFolder.get(folderId).projects.push(project);
    });
    return [...byFolder.values()]
      .map((group) => ({ ...group, projects: group.projects.slice().sort(projectSort) }))
      .filter((group) => group.projects.length);
  }

  function folderRows(input = {}) {
    const projects = Array.isArray(input.projects) ? input.projects : [];
    const activeFolderId = input.activeFolderId || "all";
    const folderCount = (folderId) => projects.filter((project) => projectFolderId(project) === folderId).length;
    const rows = [
      {
        id: "all",
        name: "All boards",
        count: projects.length,
        active: activeFolderId === "all",
        system: true,
        dropEnabled: false,
        renameEnabled: false,
        deleteEnabled: false,
      },
      {
        id: "recent",
        name: "Recent",
        count: recentProjects(input).length,
        active: activeFolderId === "recent",
        system: true,
        dropEnabled: false,
        renameEnabled: false,
        deleteEnabled: false,
      },
    ];
    orderedFolders(input).forEach((folder) => {
      const folderId = folder.id || "workspace";
      const system = Boolean(folder.system || folderId === "workspace" || folderId === "templates");
      rows.push({
        id: folderId,
        name: folder.name || folderId,
        count: folderCount(folderId),
        active: activeFolderId === folderId,
        system,
        dropEnabled: folderId !== "templates",
        renameEnabled: !system,
        deleteEnabled: !system,
      });
    });
    return rows;
  }

  function visibleGroups(input = {}) {
    const projects = Array.isArray(input.projects) ? input.projects : [];
    const activeFolderId = input.activeFolderId || "all";
    const searchedProjects = projects.filter((project) => projectMatchesQuery(project, input));
    if (activeFolderId === "recent") {
      const items = recentProjects({ ...input, projects: searchedProjects });
      return items.length ? [{ folder: { id: "recent", name: "Recent" }, projects: items }] : [];
    }
    const visibleProjects = searchedProjects
      .filter((project) => activeFolderId === "all" || projectFolderId(project) === activeFolderId)
      .slice()
      .sort(projectSort);
    return groupProjectsByFolder({ ...input, projects: visibleProjects });
  }

  function emptyState(input = {}) {
    const query = String(input.query || "").trim();
    const activeFolderId = input.activeFolderId || "all";
    const folder = knownFolders(input).find((item) => item.id === activeFolderId);
    if (query) {
      return {
        title: "No matching boards",
        detail: "Try another search or clear the search field.",
        action: "clear-search",
      };
    }
    if (activeFolderId === "recent") {
      return {
        title: "No recent boards yet",
        detail: "Open a board and it will appear here.",
        action: "",
      };
    }
    return {
      title: activeFolderId === "all" ? "No boards yet" : `No boards in ${folder?.name || "this folder"}`,
      detail: "Create a board here and it will appear in this workspace.",
      action: "new-board",
    };
  }

  function normalizeFolderValue(value, defaultFolderId = "workspace") {
    return value === "templates" ? defaultFolderId : value || defaultFolderId;
  }

  function formNameValue(mode, input = {}) {
    const project = input.project || {};
    const folder = input.folder || {};
    const values = {
      "new-project": "Untitled board",
      "new-folder": "New folder",
      "rename-project": project.name || "",
      "rename-folder": folder.name || "",
      "duplicate-project": `${project.name || "Board"} copy`,
    };
    return values[mode] || "";
  }

  function formMessage(mode, input = {}) {
    const project = input.project || {};
    const folder = input.folder || {};
    if (mode === "delete-project") {
      return `Delete "${project.name || input.projectId}"? This removes the board file from the workspace.`;
    }
    if (mode === "delete-folder") {
      const count = Number(input.folderProjectCount || 0);
      return `Delete folder "${folder.name || input.folderId}"? ${count} board${count === 1 ? "" : "s"} inside will stay safe and move to Workspace. No boards will be deleted.`;
    }
    return "";
  }

  function formPlan(input = {}) {
    const mode = input.mode || "";
    const defaultFolderId = input.defaultFolderId || "workspace";
    const targetFolderId = input.folderId || input.project?.folderId || input.currentTargetFolderId || defaultFolderId;
    const needsName = NAME_MODES.has(mode);
    const needsFolder = FOLDER_MODES.has(mode);
    const deleting = DELETE_MODES.has(mode);
    return {
      mode,
      title: FORM_TITLES[mode] || "Board",
      needsName,
      needsFolder,
      deleting,
      danger: deleting,
      nameValue: formNameValue(mode, input),
      folderValue: normalizeFolderValue(targetFolderId, defaultFolderId),
      message: formMessage(mode, input),
      submitLabel: mode === "delete-folder" ? "Delete folder only" : deleting ? "Delete" : mode === "move-project" ? "Move" : "Save",
      focusTarget: needsName ? "name" : needsFolder ? "folder" : "submit",
      selectName: needsName,
    };
  }

  function submitPlan(input = {}) {
    const mode = input.mode || "";
    const name = String(input.name || "").trim();
    const folderId = input.folderId || input.defaultFolderId || "workspace";
    if (NAME_MODES.has(mode) && !name) return { ok: false, error: "Name is required." };
    return {
      ok: true,
      action: mode,
      name,
      folderId,
    };
  }

  return {
    createProjectBrowserPolicy,
    currentActions: (input, sharePolicy) => currentActions(input, sharePolicy),
    rowState: (input, sharePolicy) => rowState(input, sharePolicy),
    canRunAction: (input, sharePolicy) => canRunAction(input, sharePolicy),
    newProjectFolderId,
    folderName,
    orderedFolders,
    folderRows,
    visibleGroups,
    emptyState,
    formPlan,
    submitPlan,
  };
});
