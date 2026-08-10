(function initTableEditingModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCTableEditing = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createTableEditingModule() {
  function createTableEditing(options = {}) {
    const inlineHtmlToMarkdown = typeof options.inlineHtmlToMarkdown === "function"
      ? options.inlineHtmlToMarkdown
      : defaultInlineHtmlToMarkdown;
    const cellAddress = typeof options.cellAddress === "function" ? options.cellAddress : defaultCellAddress;
    const tableDataForNode = typeof options.tableDataForNode === "function" ? options.tableDataForNode : defaultTableDataForNode;

    function tableCellElementToMarkdown(cell) {
      const root = cell?.querySelector?.(".table-cell-content") || cell;
      const hasInlineMarkup = Boolean(root?.querySelector?.("a, .inline-assign-chip, strong, b, em, i, code, br"));
      return (hasInlineMarkup ? inlineHtmlToMarkdown(root) : root?.textContent || "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\u00a0/g, " ")
        .trim();
    }

    function tableCellEditPlan(input = {}) {
      const cell = input.cell;
      const tableId = String(input.tableId || input.node?.id || "").trim();
      const rowIndex = Number(input.rowIndex ?? cell?.dataset?.row);
      const colIndex = Number(input.colIndex ?? cell?.dataset?.col);
      if (!tableId || !cell || !Number.isFinite(rowIndex) || !Number.isFinite(colIndex)) {
        return { ok: false, changed: false, reason: "invalid-cell" };
      }
      const node = input.node || {};
      const data = Array.isArray(input.data) ? input.data : tableDataForNode(node);
      const previousValue = String(input.previousValue ?? cell?.dataset?.raw ?? data[rowIndex]?.[colIndex] ?? "");
      const nextValue = String(input.nextValue ?? tableCellElementToMarkdown(cell));
      const address = String(input.address || cell?.dataset?.address || cellAddress(rowIndex, colIndex));
      const changed = nextValue !== previousValue;
      return {
        ok: true,
        changed,
        tableId,
        rowIndex,
        colIndex,
        address,
        previousValue,
        nextValue,
        operation: changed
          ? {
            type: "table.cell.update",
            objectId: tableId,
            address,
            rowIndex,
            colIndex,
            previousValue,
            nextValue,
          }
          : null,
      };
    }

    function tableTitleRenamePlan(input = {}) {
      const previousId = String(input.previousId || "").trim();
      const nextId = String(input.nextText ?? input.nextId ?? "").trim().replace(/^#/, "");
      const validObjectId = typeof input.validObjectId === "function" ? input.validObjectId : defaultValidObjectId;
      const objectIdIsAvailable = typeof input.objectIdIsAvailable === "function" ? input.objectIdIsAvailable : () => true;
      if (!previousId) return { ok: false, changed: false, previousId, nextId, reason: "missing-previous", status: "" };
      if (!nextId || nextId === previousId) {
        return { ok: true, changed: false, previousId, nextId: nextId || previousId, reason: "unchanged", status: "" };
      }
      if (!validObjectId(nextId)) {
        return { ok: false, changed: false, previousId, nextId, reason: "invalid", status: "Table id must start with a letter" };
      }
      if (!objectIdIsAvailable(nextId, previousId)) {
        return { ok: false, changed: false, previousId, nextId, reason: "unavailable", status: `#${nextId} already exists` };
      }
      return {
        ok: true,
        changed: true,
        previousId,
        nextId,
        reason: "rename",
        status: `Renamed #${previousId} to #${nextId}`,
      };
    }

    function tableTitleRenameSourcePatch(input = {}) {
      const source = String(input.source ?? "");
      const plan = input.plan || {};
      const block = input.block || {};
      const previousId = String(plan.previousId || input.previousId || "").trim();
      const nextId = String(plan.nextId || input.nextId || "").trim();
      if (!plan.ok || !plan.changed) {
        return { ok: Boolean(plan.ok), changed: false, previousId, nextId, reason: plan.reason || "unchanged", source, status: plan.status || "" };
      }
      if (!previousId || !nextId) {
        return { ok: false, changed: false, previousId, nextId, reason: "missing-rename-id", source, status: "" };
      }
      if (!Number.isFinite(Number(block.headerStart)) || !Number.isFinite(Number(block.headerEnd)) || !block.header) {
        return { ok: false, changed: false, previousId, nextId, reason: "missing-block", source, status: "" };
      }

      const escapedPrevious = escapeRegExp(previousId);
      const header = String(block.header).replace(new RegExp(`(^|\\s)#${escapedPrevious}(?=\\s|$)`), `$1#${nextId}`);
      let nextSource = `${source.slice(0, Number(block.headerStart))}${header}${source.slice(Number(block.headerEnd))}`;
      nextSource = nextSource
        .replace(new RegExp(`\\b${escapedPrevious}(\\.[A-Za-z]+)`, "g"), `${nextId}$1`)
        .replace(new RegExp(`#${escapedPrevious}!`, "g"), `#${nextId}!`)
        .replace(new RegExp(`\\b${escapedPrevious}!`, "g"), `${nextId}!`)
        .replace(new RegExp(`@${escapedPrevious}\\b`, "g"), `@${nextId}`)
        .replace(new RegExp(`#${escapedPrevious}\\b`, "g"), `#${nextId}`);

      return {
        ok: true,
        changed: nextSource !== source,
        previousId,
        nextId,
        reason: "rename",
        source: nextSource,
        status: plan.status || `Renamed #${previousId} to #${nextId}`,
      };
    }

    function tableTitleEditStartPlan(input = {}) {
      const title = input.title;
      const previousId = String(input.previousId || input.node?.id || "").trim();
      if (!previousId || !title) return { ok: false, reason: "invalid-title", previousId, title };
      return {
        ok: true,
        previousId,
        title,
        editableText: previousId,
        lockId: previousId,
        selectAll: true,
        activeEdit: { previousId, title },
      };
    }

    function tableTitleEditFinishPlan(input = {}) {
      const previousId = String(input.previousId || input.renamePlan?.previousId || "").trim();
      const renamePlan = input.renamePlan || {};
      if (!previousId) return { ok: false, changed: false, reason: "missing-previous", previousId };
      if (!renamePlan.ok) {
        return {
          ok: true,
          changed: false,
          reason: renamePlan.reason || "invalid",
          status: renamePlan.status || "",
          renderOnly: true,
          needsSourcePatch: false,
          clearEditable: true,
          releaseLockId: previousId,
          selectTableId: previousId,
        };
      }
      if (!renamePlan.changed) {
        return {
          ok: true,
          changed: false,
          reason: renamePlan.reason || "unchanged",
          status: renamePlan.status || "",
          renderOnly: true,
          needsSourcePatch: false,
          clearEditable: true,
          releaseLockId: previousId,
          selectTableId: previousId,
        };
      }
      return {
        ok: true,
        changed: true,
        reason: renamePlan.reason || "rename",
        previousId,
        nextId: renamePlan.nextId,
        status: renamePlan.status || "",
        renderOnly: false,
        needsSourcePatch: true,
        clearEditable: true,
        releaseLockId: previousId,
        selectTableId: renamePlan.nextId,
      };
    }

    function tableTitleEditCancelPlan(input = {}) {
      const previousId = String(input.previousId || input.activeEdit?.previousId || "").trim();
      if (!previousId) return { ok: false, reason: "missing-previous", previousId };
      return {
        ok: true,
        previousId,
        restoreText: `#${previousId}`,
        clearEditable: true,
        releaseLockId: previousId,
        selectTableId: previousId,
      };
    }

    return {
      tableCellElementToMarkdown,
      tableCellEditPlan,
      tableTitleRenamePlan,
      tableTitleRenameSourcePatch,
      tableTitleEditStartPlan,
      tableTitleEditFinishPlan,
      tableTitleEditCancelPlan,
    };
  }

  function defaultInlineHtmlToMarkdown(root) {
    return String(root?.textContent || "");
  }

  function defaultTableDataForNode(node = {}) {
    if (Array.isArray(node.data)) return node.data;
    return [[""]];
  }

  function defaultCellAddress(row, col) {
    let index = Math.max(0, Number(col) || 0) + 1;
    let name = "";
    while (index > 0) {
      const remainder = (index - 1) % 26;
      name = String.fromCharCode(65 + remainder) + name;
      index = Math.floor((index - 1) / 26);
    }
    return `${name}${Math.max(0, Number(row) || 0) + 1}`;
  }

  function defaultValidObjectId(id) {
    return /^[A-Za-z][A-Za-z0-9_-]*$/.test(String(id || ""));
  }

  function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  return {
    createTableEditing,
  };
});
