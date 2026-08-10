_MISSING = object()


class WorkspaceProjectCatalog:
    def __init__(
        self,
        *,
        slugify_fn,
        safe_workspace_id_fn,
        default_folder_id,
        template_folder_id,
        now_fn,
        token_fn,
        ensure_access_fn,
    ):
        self.slugify_fn = slugify_fn
        self.safe_workspace_id_fn = safe_workspace_id_fn
        self.default_folder_id = default_folder_id
        self.template_folder_id = template_folder_id
        self.now_fn = now_fn
        self.token_fn = token_fn
        self.ensure_access_fn = ensure_access_fn

    def unique_project_id(self, name, projects):
        ids = {project["id"] for project in projects}
        base = self.slugify_fn(name)
        candidate = base
        index = 2
        while candidate in ids:
            candidate = f"{base}-{index}"
            index += 1
        return candidate

    def unique_folder_id(self, name, folders):
        ids = {folder["id"] for folder in folders}
        base = self.slugify_fn(name)
        if base in {self.default_folder_id, self.template_folder_id}:
            base = f"{base}-folder"
        candidate = base
        index = 2
        while candidate in ids:
            candidate = f"{base}-{index}"
            index += 1
        return candidate

    def normalize_folder_id(self, folder_id, index, allow_templates=False):
        folder_id = str(folder_id or "").strip()
        folder_ids = {folder.get("id") for folder in index.get("folders", [])}
        if folder_id == self.template_folder_id and not allow_templates:
            return self.default_folder_id
        if folder_id in folder_ids:
            return folder_id
        return self.default_folder_id

    def find_folder(self, index, folder_id):
        return next((item for item in index.get("folders", []) if item.get("id") == folder_id), None)

    def find_project(self, index, project_id):
        return next((item for item in index.get("projects", []) if item.get("id") == project_id), None)

    def create_folder(self, index, name):
        name = str(name or "New folder").strip() or "New folder"
        created = self.now_fn()
        folder = {
            "id": self.unique_folder_id(name, index.setdefault("folders", [])),
            "name": name,
            "createdAt": created,
            "updatedAt": created,
        }
        index.setdefault("folders", []).append(folder)
        return folder

    def update_folder(self, index, folder_id, name=_MISSING):
        folder = self.find_folder(index, folder_id)
        if not folder:
            return {"status": 404}
        if folder.get("system"):
            return {"status": 403}
        if name is not _MISSING:
            folder["name"] = str(name).strip() or folder["name"]
            folder["updatedAt"] = self.now_fn()
        return {"status": 200, "folder": folder}

    def delete_folder(self, index, folder_id):
        folder = self.find_folder(index, folder_id)
        if not folder:
            return {"status": 404}
        if folder.get("system") or folder_id in {self.default_folder_id, self.template_folder_id}:
            return {"status": 403}
        moved_projects = 0
        index["folders"] = [item for item in index.get("folders", []) if item.get("id") != folder_id]
        for project in index.get("projects", []):
            if project.get("folderId") == folder_id:
                project["folderId"] = self.default_folder_id
                project["updatedAt"] = self.now_fn()
                moved_projects += 1
        return {"status": 200, "movedProjects": moved_projects}

    def create_project(self, index, workspace_id, name, folder_id=None):
        name = str(name or "Untitled board").strip() or "Untitled board"
        projects = index.setdefault("projects", [])
        normalized_folder_id = self.normalize_folder_id(folder_id, index)
        id_seed = f"{self.safe_workspace_id_fn(workspace_id)[:10]}-{name}"
        project_id = self.unique_project_id(id_seed, projects)
        created = self.now_fn()
        project = {
            "id": project_id,
            "name": name,
            "folderId": normalized_folder_id,
            "shareId": self.token_fn(index),
            "createdAt": created,
            "updatedAt": created,
        }
        projects.append(project)
        self.ensure_access_fn(project, index)
        index["currentId"] = project_id
        return project

    def duplicate_project(self, index, workspace_id, source_project, name, folder_id=None):
        requested_folder_id = folder_id or (
            self.default_folder_id if source_project.get("template") else source_project.get("folderId")
        )
        project = self.create_project(index, workspace_id, name, requested_folder_id)
        project["template"] = False
        return project

    def update_project(self, index, project_id, body, *, source_changed=False):
        project = self.find_project(index, project_id)
        if not project:
            return {"status": 404}
        if "name" in body:
            project["name"] = str(body["name"]).strip() or project["name"]
        if "folderId" in body and not project.get("template"):
            project["folderId"] = self.normalize_folder_id(body.get("folderId"), index)
        can_write_source = source_changed and not project.get("template")
        if can_write_source:
            project["updatedAt"] = self.now_fn()
        index["currentId"] = project_id
        return {"status": 200, "project": project, "canWriteSource": can_write_source}

    def delete_project(self, index, project_id):
        project = self.find_project(index, project_id)
        if not project:
            return {"status": 404}
        if project.get("template"):
            return {"status": 403}
        index["projects"] = [item for item in index.get("projects", []) if item.get("id") != project_id]
        if not index["projects"]:
            return {"status": 200, "project": project, "needsReplacement": True}
        if index.get("currentId") == project_id:
            index["currentId"] = index["projects"][0]["id"]
        return {"status": 200, "project": project, "needsReplacement": False}
