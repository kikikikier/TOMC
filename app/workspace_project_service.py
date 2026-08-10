class WorkspaceProjectService:
    def __init__(
        self,
        *,
        project_catalog,
        source_store,
        load_index_fn,
        save_index_fn,
        load_index_with_previews_fn,
        sample_source_fn,
        now_fn,
        channel_id_fn,
        broadcast_fn,
    ):
        self.project_catalog = project_catalog
        self.source_store = source_store
        self.load_index_fn = load_index_fn
        self.save_index_fn = save_index_fn
        self.load_index_with_previews_fn = load_index_with_previews_fn
        self.sample_source_fn = sample_source_fn
        self.now_fn = now_fn
        self.channel_id_fn = channel_id_fn
        self.broadcast_fn = broadcast_fn

    @staticmethod
    def response(status, payload=None):
        return {"status": status, "payload": payload}

    def stored_source_after_write(self, project_id, workspace_id, fallback_source):
        try:
            stored_source = self.source_store.read(project_id, workspace_id)
        except AttributeError:
            stored_source = None
        return stored_source if stored_source is not None else str(fallback_source)

    def create_folder(self, workspace_id, name):
        index = self.load_index_fn(workspace_id)
        folder = self.project_catalog.create_folder(index, name)
        self.save_index_fn(index, workspace_id)
        return self.response(201, folder)

    def update_folder(self, workspace_id, folder_id, body):
        index = self.load_index_fn(workspace_id)
        if "name" in body:
            result = self.project_catalog.update_folder(index, folder_id, body["name"])
        else:
            result = self.project_catalog.update_folder(index, folder_id)
        if result["status"] != 200:
            return self.response(result["status"])
        self.save_index_fn(index, workspace_id)
        return self.response(200, result["folder"])

    def delete_folder(self, workspace_id, folder_id):
        index = self.load_index_fn(workspace_id)
        result = self.project_catalog.delete_folder(index, folder_id)
        if result["status"] != 200:
            return self.response(result["status"])
        self.save_index_fn(index, workspace_id)
        payload = {
            **self.load_index_with_previews_fn(workspace_id),
            "movedProjects": result["movedProjects"],
        }
        return self.response(200, payload)

    def create_project(self, workspace_id, body):
        name = str(body.get("name") or "Untitled board").strip() or "Untitled board"
        source = str(body.get("source") or self.sample_source_fn())
        index = self.load_index_fn(workspace_id)
        project = self.project_catalog.create_project(index, workspace_id, name, body.get("folderId"))
        if not self.source_store.write(project["id"], workspace_id, source):
            return self.response(500)
        source = self.stored_source_after_write(project["id"], workspace_id, source)
        self.save_index_fn(index, workspace_id)
        return self.response(201, {**project, "source": source})

    def duplicate_project(self, workspace_id, project_id, body):
        index = self.load_index_fn(workspace_id)
        source_project = self.project_catalog.find_project(index, project_id)
        if not source_project or not self.source_store.exists(project_id, workspace_id):
            return self.response(404)
        name = str(body.get("name") or f"{source_project['name']} copy").strip() or "Board copy"
        project = self.project_catalog.duplicate_project(index, workspace_id, source_project, name, body.get("folderId"))
        source = self.source_store.copy(project_id, project["id"], workspace_id)
        if source is None:
            return self.response(404)
        self.save_index_fn(index, workspace_id)
        return self.response(201, {**project, "source": source})

    def update_project(self, workspace_id, project_id, body):
        index = self.load_index_fn(workspace_id)
        result = self.project_catalog.update_project(index, project_id, body, source_changed="source" in body)
        if result["status"] != 200:
            return self.response(result["status"])
        project = result["project"]
        source_changed = "source" in body and result["canWriteSource"]
        if source_changed and not self.source_store.write(project_id, workspace_id, body["source"]):
            return self.response(404)
        self.save_index_fn(index, workspace_id)
        if source_changed:
            source = self.stored_source_after_write(project_id, workspace_id, body["source"])
            self.broadcast_project_update(workspace_id, project_id, project, source, body.get("clientId"))
        return self.response(200, project)

    def update_project_source(self, workspace_id, project_id, source, client_id=""):
        index = self.load_index_fn(workspace_id)
        project = self.project_catalog.find_project(index, project_id)
        if not project:
            return self.response(404)
        if project.get("template"):
            return self.response(403)
        if not self.source_store.write(project_id, workspace_id, source):
            return self.response(404)
        source = self.stored_source_after_write(project_id, workspace_id, source)
        project["updatedAt"] = self.now_fn()
        index["currentId"] = project_id
        self.save_index_fn(index, workspace_id)
        self.broadcast_project_update(workspace_id, project_id, project, source, client_id)
        return self.response(200, {"project": project, "source": source})

    def delete_project(self, workspace_id, project_id):
        index = self.load_index_fn(workspace_id)
        result = self.project_catalog.delete_project(index, project_id)
        if result["status"] != 200:
            return self.response(result["status"])
        self.source_store.delete(project_id, workspace_id)
        if result["needsReplacement"]:
            self.save_index_fn({"currentId": "", "projects": []}, workspace_id)
            return self.create_project(workspace_id, {})
        self.save_index_fn(index, workspace_id)
        return self.response(200, index)

    def broadcast_project_update(self, workspace_id, project_id, project, source, client_id=""):
        self.broadcast_fn(
            self.channel_id_fn(workspace_id, project_id),
            "project-update",
            {"projectId": project_id, "project": project, "source": source},
            exclude=str(client_id or ""),
        )
