(function initObjectDialogStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCObjectDialogState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createObjectDialogStateModule() {
  function isTarget(value) {
    return Boolean(value && typeof value === "object" && value.type);
  }

  function copyTarget(target) {
    if (!isTarget(target)) return null;
    return { ...target };
  }

  function createObjectDialogState() {
    let linkTarget = null;
    let assignTarget = null;

    function read() {
      return {
        linkOpen: Boolean(linkTarget),
        assignOpen: Boolean(assignTarget),
        linkTarget: copyTarget(linkTarget),
        assignTarget: copyTarget(assignTarget),
      };
    }

    function linkTargetSnapshot() {
      return copyTarget(linkTarget);
    }

    function assignTargetSnapshot() {
      return copyTarget(assignTarget);
    }

    function openLink(target) {
      const nextTarget = copyTarget(target);
      if (!nextTarget) return read();
      linkTarget = nextTarget;
      return read();
    }

    function closeLink() {
      linkTarget = null;
      return read();
    }

    function openAssign(target) {
      const nextTarget = copyTarget(target);
      if (!nextTarget) return read();
      assignTarget = nextTarget;
      return read();
    }

    function closeAssign() {
      assignTarget = null;
      return read();
    }

    return {
      read,
      linkTarget: linkTargetSnapshot,
      assignTarget: assignTargetSnapshot,
      openLink,
      closeLink,
      openAssign,
      closeAssign,
    };
  }

  return {
    createObjectDialogState,
  };
});
