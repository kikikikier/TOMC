class WorkspaceProjectRead:
    def __init__(self, *, load_index_fn, source_store, preview_fn):
        self.load_index_fn = load_index_fn
        self.source_store = source_store
        self.preview_fn = preview_fn

    @staticmethod
    def response(status, payload=None):
        return {"status": status, "payload": payload}

    def index_with_previews(self, workspace_id):
        index = self.load_index_fn(workspace_id)
        projects = []
        for project in index.get("projects", []):
            projects.append({
                **project,
                "preview": self.preview_fn(project.get("id"), workspace_id),
            })
        return self.response(200, {**index, "projects": projects})

    def project_with_source(self, workspace_id, project_id):
        index = self.load_index_fn(workspace_id)
        project = next((item for item in index.get("projects", []) if item.get("id") == project_id), None)
        if not project:
            return self.response(404)
        source = self.source_store.read(project_id, workspace_id)
        if source is None:
            return self.response(404)
        return self.response(200, {**project, "source": source})
