import hmac
import os
import secrets
import time


class SelfHostAdminStore:
    def __init__(self, *, now_fn=None):
        self.now_fn = now_fn or (lambda: int(time.time() * 1000))
        self.sessions = {}

    def initialize(self):
        return None

    def bootstrap_from_env(self):
        return None

    def record_metrics_sample(self, timestamp, metrics):
        return None

    def counts(self):
        return {
            "admins": 1 if self._admin_username() else 0,
            "sessions": len(self.sessions),
            "accountSessions": 0,
            "accounts": 1,
            "workspaces": 1,
            "activeInvites": 0,
            "redeemedInvites": 0,
        }

    def admin_from_session(self, token):
        token = str(token or "").strip()
        session = self.sessions.get(token)
        if not session:
            return None
        if int(session.get("expiresAt") or 0) <= self.now_fn():
            self.sessions.pop(token, None)
            return None
        return self._admin_payload(session["id"], session["username"])

    def login(self, username, password, request_context=None):
        username = str(username or "").strip()
        password = str(password or "")
        expected_username = self._admin_username()
        expected_password = os.environ.get("TOMC_ADMIN_BOOTSTRAP_PASSWORD") or ""
        if not expected_username or not expected_password:
            return None
        if not hmac.compare_digest(username, expected_username):
            return None
        if not hmac.compare_digest(password, expected_password):
            return None
        token = secrets.token_urlsafe(32)
        expires_at = self.now_fn() + 1000 * 60 * 60 * 12
        self.sessions[token] = {
            "id": "selfhost-admin",
            "username": expected_username,
            "expiresAt": expires_at,
        }
        return {"token": token, "expiresAt": expires_at}

    def logout(self, token):
        self.sessions.pop(str(token or "").strip(), None)

    def _admin_username(self):
        return str(os.environ.get("TOMC_ADMIN_BOOTSTRAP_USERNAME") or "").strip()

    def _admin_payload(self, admin_id, username):
        return {
            "id": admin_id,
            "username": username,
            "displayName": username,
            "role": "owner",
        }
