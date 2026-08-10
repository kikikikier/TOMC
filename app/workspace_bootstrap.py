import template_catalog


class WorkspaceBootstrap:
    def __init__(
        self,
        workspace_paths,
        index_store,
        source_store,
        *,
        template_definitions_fn,
        default_folder_id,
        template_folder_id,
        safe_workspace_id_fn,
        sample_source_fn,
        token_fn,
        ensure_access_fn,
        now_fn,
        after_index_save_fn=None,
    ):
        self.workspace_paths = workspace_paths
        self.index_store = index_store
        self.source_store = source_store
        self.template_definitions_fn = template_definitions_fn
        self.default_folder_id = default_folder_id
        self.template_folder_id = template_folder_id
        self.safe_workspace_id_fn = safe_workspace_id_fn
        self.sample_source_fn = sample_source_fn
        self.token_fn = token_fn
        self.ensure_access_fn = ensure_access_fn
        self.now_fn = now_fn
        self.after_index_save_fn = after_index_save_fn or (lambda _workspace_id: None)

    def ensure(self, workspace_id=None):
        self.workspace_paths.workspace_projects_dir(workspace_id).mkdir(parents=True, exist_ok=True)
        self.workspace_paths.workspace_asset_upload_dir(workspace_id).mkdir(parents=True, exist_ok=True)
        index_path = self.workspace_paths.workspace_index_path(workspace_id)
        created = False
        changed = False
        if index_path.exists():
            index = self.index_store.load(workspace_id)
        else:
            index = self.starter_index(workspace_id)
            created = True
            changed = True

        if self.migrate_index(index):
            changed = True
        if self.sync_template_projects(index, workspace_id):
            changed = True
        if changed:
            self.index_store.save(index, workspace_id)
            self.after_index_save_fn(workspace_id)
        return {"index": index, "created": created, "changed": changed}

    def starter_index(self, workspace_id=None):
        created = self.now_fn()
        project_id = f"board-{self.safe_workspace_id_fn(workspace_id)[:18]}" if workspace_id else "main-board"
        self.source_store.write(project_id, workspace_id, self.sample_source_fn())
        return {
            "currentId": project_id,
            "folders": [
                {"id": self.default_folder_id, "name": "Workspace", "createdAt": created, "updatedAt": created},
            ],
            "projects": [
                {
                    "id": project_id,
                    "name": "Main board",
                    "folderId": self.default_folder_id,
                    "shareId": self.token_fn({"projects": []}),
                    "createdAt": created,
                    "updatedAt": created,
                }
            ],
        }

    def migrate_index(self, index):
        changed = False
        folders = index.setdefault("folders", [])
        now = self.now_fn()
        if not any(folder.get("id") == self.default_folder_id for folder in folders):
            folders.insert(0, {"id": self.default_folder_id, "name": "Workspace", "createdAt": now, "updatedAt": now})
            changed = True
        if not any(folder.get("id") == self.template_folder_id for folder in folders):
            folders.append({"id": self.template_folder_id, "name": "Templates", "createdAt": now, "updatedAt": now, "system": True})
            changed = True

        folder_ids = {folder.get("id") for folder in folders}
        for project in index.setdefault("projects", []):
            if self.ensure_access_fn(project, index):
                changed = True
            if project.get("id", "").startswith("template-"):
                if project.get("folderId") != self.template_folder_id:
                    project["folderId"] = self.template_folder_id
                    changed = True
                if not project.get("template"):
                    project["template"] = True
                    changed = True
            elif project.get("folderId") not in folder_ids:
                project["folderId"] = self.default_folder_id
                changed = True
            if "createdAt" not in project:
                project["createdAt"] = now
                changed = True
            if "updatedAt" not in project:
                project["updatedAt"] = project["createdAt"]
                changed = True
        return changed

    def sync_template_projects(self, index, workspace_id=None):
        return template_catalog.sync_template_projects(
            index,
            self.workspace_paths,
            workspace_id,
            self.template_definitions_fn(),
            template_folder_id=self.template_folder_id,
            token_fn=self.token_fn,
            ensure_access_fn=self.ensure_access_fn,
            now_fn=self.now_fn,
        )
