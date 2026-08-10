(function initEditLockStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCEditLockState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createEditLockStateModule() {
  function createEditLockState(options = {}) {
    const clientId = String(options.clientId || "");
    const staleMs = Math.max(0, Number(options.staleMs) || 0);
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const locks = new Map();

    function replaceRemoteLocks(snapshot = {}) {
      locks.clear();
      Object.entries(snapshot || {}).forEach(([objectId, lock]) => {
        if (!objectId || !lock || lock.clientId === clientId || isStaleLock(lock)) return;
        locks.set(objectId, lock);
      });
      return remoteLocks();
    }

    function removeClientLocks(leavingClientId) {
      const normalizedClientId = String(leavingClientId || "");
      let changed = false;
      locks.forEach((lock, objectId) => {
        if (lock.clientId === normalizedClientId) {
          locks.delete(objectId);
          changed = true;
        }
      });
      return changed;
    }

    function isLockedByOther(objectId) {
      pruneStaleLocks();
      const lock = locks.get(objectId);
      return Boolean(lock && lock.clientId !== clientId);
    }

    function lockInfo(objectId) {
      pruneStaleLocks();
      return locks.get(objectId);
    }

    function isStaleLock(lock, referenceNow = now()) {
      const updatedAt = Number(lock?.updatedAt || 0);
      return updatedAt > 0 && referenceNow - updatedAt > staleMs;
    }

    function pruneStaleLocks() {
      const referenceNow = now();
      let changed = false;
      locks.forEach((lock, objectId) => {
        if (isStaleLock(lock, referenceNow)) {
          locks.delete(objectId);
          changed = true;
        }
      });
      return changed;
    }

    function remoteLocks() {
      return [...locks.entries()];
    }

    function clear() {
      locks.clear();
    }

    return {
      replaceRemoteLocks,
      removeClientLocks,
      isLockedByOther,
      lockInfo,
      isStaleLock,
      pruneStaleLocks,
      remoteLocks,
      clear,
    };
  }

  return {
    createEditLockState,
  };
});
