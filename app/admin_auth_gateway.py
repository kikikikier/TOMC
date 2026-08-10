class AdminAuthGateway:
    def __init__(self, *, admin_store_fn, bootstrap_configured_fn):
        self.admin_store_fn = admin_store_fn
        self.bootstrap_configured_fn = bootstrap_configured_fn

    @staticmethod
    def response(status, payload=None, *, set_admin_cookie=None, clear_admin_cookie=False):
        return {
            "status": status,
            "payload": payload,
            "setAdminCookie": set_admin_cookie,
            "clearAdminCookie": clear_admin_cookie,
        }

    def admin_store(self):
        return self.admin_store_fn()

    def session(self, token):
        admin = self.admin_store().admin_from_session(token)
        return self.response(200, {
            "ok": True,
            "authenticated": bool(admin),
            "admin": admin,
            "bootstrapConfigured": self.bootstrap_configured_fn(),
        })

    def login(self, body, request_context):
        session = self.admin_store().login(body.get("username"), body.get("password"), request_context)
        if not session:
            return self.response(401, {"ok": False, "error": "invalid_credentials"})
        admin = self.admin_store().admin_from_session(session["token"])
        return self.response(
            200,
            {"ok": True, "admin": admin},
            set_admin_cookie={"token": session["token"], "expiresAt": session["expiresAt"]},
        )

    def logout(self, token):
        self.admin_store().logout(token)
        return self.response(200, {"ok": True}, clear_admin_cookie=True)

    def require_admin(self, token):
        admin = self.admin_store().admin_from_session(token)
        if not admin:
            return {
                "status": 401,
                "payload": {"ok": False, "error": "unauthenticated"},
                "admin": None,
            }
        return {
            "status": 200,
            "payload": {"ok": True},
            "admin": admin,
        }
