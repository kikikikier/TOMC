(function initAccessSessionStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCAccessSessionState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createAccessSessionStateModule() {
  function cloneAccount(account) {
    if (!account || typeof account !== "object" || Array.isArray(account)) return null;
    return { ...account };
  }

  function normalizeSession(session) {
    const source = session && typeof session === "object" && !Array.isArray(session) ? session : {};
    const sessionExpired = Boolean(source.sessionExpired);
    const account = sessionExpired ? null : cloneAccount(source.account);
    const authenticated = Boolean(!sessionExpired && source.authenticated && account);
    return {
      ok: Boolean(source.ok && !sessionExpired),
      authenticated,
      account: authenticated ? account : null,
      sessionExpired,
    };
  }

  function anonymousSession() {
    return {
      ok: false,
      authenticated: false,
      account: null,
      sessionExpired: false,
    };
  }

  function createAccessSessionState(options = {}) {
    let session = options.initialSession ? normalizeSession(options.initialSession) : anonymousSession();

    function read() {
      return {
        ...session,
        account: cloneAccount(session.account),
      };
    }

    function setSession(nextSession) {
      session = normalizeSession(nextSession);
      return read();
    }

    function failSession() {
      session = anonymousSession();
      return read();
    }

    function isAuthenticated() {
      return Boolean(session.authenticated);
    }

    function isExpired() {
      return Boolean(session.sessionExpired);
    }

    return {
      read,
      setSession,
      failSession,
      isAuthenticated,
      isExpired,
    };
  }

  return {
    createAccessSessionState,
    normalizeSession,
  };
});
