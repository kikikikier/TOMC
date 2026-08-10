class RealtimeContextResolver:
    def __init__(
        self,
        *,
        access_adapter,
        find_project_by_share_id_fn,
        load_index_fn,
        source_store,
        channel_id_fn,
    ):
        self.access_adapter = access_adapter
        self.find_project_by_share_id_fn = find_project_by_share_id_fn
        self.load_index_fn = load_index_fn
        self.source_store = source_store
        self.channel_id_fn = channel_id_fn

    @staticmethod
    def response(status, *, payload=None, context=None, clear_user_cookie=False):
        return {
            "status": status,
            "payload": payload,
            "context": context,
            "clearUserCookie": clear_user_cookie,
        }

    def resolve(self, project_id, *, share_id="", account=None, token_present=False, require_edit=False):
        project_id = str(project_id or "").strip()
        share_id = str(share_id or "").strip()
        if share_id:
            return self.resolve_shared(
                project_id,
                share_id=share_id,
                account=account,
                token_present=token_present,
                require_edit=require_edit,
            )
        return self.resolve_owner(project_id, account=account, require_edit=require_edit)

    def resolve_shared(self, project_id, *, share_id, account=None, token_present=False, require_edit=False):
        found = self.find_project_by_share_id_fn(share_id, include_source=False)
        if not found:
            return self.response(404)
        access = self.access_adapter.share_realtime_permission(
            found,
            project_id,
            account,
            token_present=token_present,
            require_edit=require_edit,
        )
        return self.response_from_access(access)

    def resolve_owner(self, project_id, *, account=None, require_edit=False):
        if not account:
            return self.response(
                403,
                payload={"ok": False, "error": "access_required"},
            )
        workspace_id = account.get("id")
        if not project_id or not self.source_store.exists(project_id, workspace_id):
            return self.response(400)
        index = self.load_index_fn(workspace_id)
        project = self.find_project(index, project_id)
        if not project:
            return self.response(404)
        access = self.access_adapter.owner_realtime_permission(
            project,
            project_id,
            workspace_id,
            require_edit=require_edit,
        )
        return self.response_from_access(access)

    def response_from_access(self, access):
        if not access.get("ok"):
            status = access.get("status", 403)
            if status == 404:
                return self.response(404)
            return self.response(
                status,
                payload={
                    "ok": False,
                    "error": access.get("error") or "forbidden",
                    "sessionExpired": access.get("sessionExpired", False),
                },
                clear_user_cookie=access.get("clearUserCookie", False),
            )
        project_id = access["projectId"]
        workspace_id = access["workspaceId"]
        return self.response(
            200,
            context={
                "workspaceId": workspace_id,
                "projectId": project_id,
                "project": access["project"],
                "channelId": self.channel_id_fn(workspace_id, project_id),
                "canEdit": access["canEdit"],
                "accessRole": access["accessRole"],
            },
        )

    @staticmethod
    def find_project(index, project_id):
        for project in index.get("projects", []):
            if project.get("id") == project_id:
                return project
        return None
