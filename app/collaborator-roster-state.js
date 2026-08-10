(function initCollaboratorRosterStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCCollaboratorRosterState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createCollaboratorRosterStateModule() {
  function normalizeClientId(value) {
    return String(value || "").trim();
  }

  function cloneValue(value) {
    if (Array.isArray(value)) return value.map(cloneValue);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneValue(item)]));
    }
    return value;
  }

  function clonePerson(person) {
    if (!person || typeof person !== "object") return null;
    const clientId = normalizeClientId(person.clientId);
    if (!clientId) return null;
    return {
      ...cloneValue(person),
      clientId,
    };
  }

  function createCollaboratorRosterState() {
    const collaborators = new Map();

    function people() {
      return [...collaborators.values()].map(clonePerson);
    }

    function upsert(person, options = {}) {
      const cloned = clonePerson(person);
      const excludeClientId = normalizeClientId(options.excludeClientId);
      const clientId = cloned?.clientId || "";
      if (!cloned || !clientId || clientId === excludeClientId) {
        return { action: "ignored", clientId, person: null, size: collaborators.size };
      }
      collaborators.set(clientId, cloned);
      return { action: "upserted", clientId, person: clonePerson(cloned), size: collaborators.size };
    }

    function remove(clientId) {
      const safeClientId = normalizeClientId(clientId);
      const person = safeClientId ? clonePerson(collaborators.get(safeClientId)) : null;
      const removed = safeClientId ? collaborators.delete(safeClientId) : false;
      return {
        action: removed ? "removed" : "missing",
        clientId: safeClientId,
        person: removed ? person : null,
        size: collaborators.size,
      };
    }

    function replace(items = [], options = {}) {
      collaborators.clear();
      const candidates = Array.isArray(items) ? items : [];
      candidates.forEach((person) => upsert(person, options));
      return { action: "replaced", people: people(), size: collaborators.size };
    }

    function clear() {
      const cleared = collaborators.size;
      collaborators.clear();
      return { action: "cleared", size: collaborators.size, cleared };
    }

    function snapshot() {
      return { people: people(), size: collaborators.size };
    }

    return {
      clear,
      people,
      remove,
      replace,
      snapshot,
      upsert,
    };
  }

  return { createCollaboratorRosterState };
});
