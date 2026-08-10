class PublicBoardGateway:
    def __init__(self, *, find_project_by_share_id_fn, access_adapter, project_service):
        self.find_project_by_share_id_fn = find_project_by_share_id_fn
        self.access_adapter = access_adapter
        self.project_service = project_service

    @staticmethod
    def response(status, payload=None, clear_user_cookie=False):
        return {"status": status, "payload": payload, "clearUserCookie": clear_user_cookie}

    def get_public_project(self, share_id, *, account=None, token_present=False):
        found = self.find_project_by_share_id_fn(share_id)
        if not found:
            return self.response(404)
        access = self.access_adapter.public_project_permission(found, account, token_present=token_present)
        if not access["ok"]:
            return self.response(
                access["status"],
                {
                    "ok": False,
                    "error": access["error"],
                    "sessionExpired": access.get("sessionExpired", False),
                },
                clear_user_cookie=access.get("clearUserCookie", False),
            )
        return self.response(200, self.access_adapter.public_board_payload(
            found["project"],
            found["source"],
            share_id,
            access["accessRole"],
            access["canEdit"],
            include_access=access["includeAccess"],
        ))

    def update_public_project(self, share_id, body, *, account=None, token_present=False):
        found = self.find_project_by_share_id_fn(share_id)
        if not found:
            return self.response(404)
        access = self.access_adapter.public_project_permission(found, account, token_present=token_present)
        if not access["ok"]:
            return self.response(
                access["status"],
                {
                    "ok": False,
                    "error": access["error"],
                    "sessionExpired": access.get("sessionExpired", False),
                },
                clear_user_cookie=access.get("clearUserCookie", False),
            )
        if not access["canEdit"] or found["project"].get("template"):
            return self.response(403, {"ok": False, "error": "forbidden"})

        source = str(body.get("source") if "source" in body else found["source"])
        project_id = found["project"].get("id")
        result = self.project_service.update_project_source(
            found["workspaceId"],
            project_id,
            source,
            client_id=body.get("clientId"),
        )
        if result["status"] != 200:
            return self.response(result["status"])
        project = result["payload"]["project"]
        stored_source = result["payload"].get("source", source)
        return self.response(200, self.access_adapter.public_board_payload(
            project,
            stored_source,
            share_id,
            access["accessRole"],
            True,
            include_access=access["includeAccess"],
        ))
