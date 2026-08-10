(function initShortcutFocusPolicy(global) {
  "use strict";

  function permissions(input = {}) {
    const textEditing = Boolean(
      input.sourceFocused ||
      input.inspectorFocused ||
      input.contentEditable ||
      input.formControl,
    );
    const boardBlocked = textEditing || Boolean(input.arrowEditorOpen);
    return {
      textEditing,
      boardUndoAllowed: !boardBlocked,
      boardEditingAllowed: !boardBlocked,
    };
  }

  const api = Object.freeze({
    permissions,
  });

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TOMCShortcutFocusPolicy = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
