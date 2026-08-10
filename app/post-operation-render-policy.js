(function initPostOperationRenderPolicyModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPostOperationRenderPolicy = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPostOperationRenderPolicyModule() {
  function normalizeDirtyHandlers(handlers = []) {
    return (Array.isArray(handlers) ? handlers : [])
      .map((handler, index) => {
        if (typeof handler === "function") {
          return { id: handler.name || `handler-${index}`, render: handler };
        }
        if (handler && typeof handler.render === "function") {
          return { id: handler.id || `handler-${index}`, render: handler.render };
        }
        return null;
      })
      .filter(Boolean);
  }

  function createPostOperationRenderPolicy(options = {}) {
    const dirtyHandlers = normalizeDirtyHandlers(options.dirtyHandlers);
    const renderFull = options.renderFull;
    if (typeof renderFull !== "function") {
      throw new Error("Post Operation Render Policy requires a renderFull adapter");
    }
    return {
      renderOne(op, renderOptions = {}) {
        return renderOne(op, renderOptions, { dirtyHandlers, renderFull });
      },
      renderMany(ops, renderOptions = {}) {
        return renderMany(ops, renderOptions, { dirtyHandlers, renderFull });
      },
    };
  }

  function tryDirtyRender(op, adapters = {}) {
    if (!op) return "";
    for (const handler of adapters.dirtyHandlers || []) {
      if (handler.render(op)) return handler.id;
    }
    return "";
  }

  function renderOne(op, options = {}, adapters = {}) {
    const handlerId = tryDirtyRender(op, adapters);
    if (handlerId) return { fullRender: false, dirtyRender: true, handlerId };
    if (options.allowFullRender === false) {
      return { fullRender: false, dirtyRender: false, skippedFullRender: true };
    }
    adapters.renderFull({ ...options, operation: op, fit: Boolean(options.fit) });
    return { fullRender: true, dirtyRender: false };
  }

  function renderMany(ops, options = {}, adapters = {}) {
    const operations = (Array.isArray(ops) ? ops : [ops]).filter(Boolean);
    let dirtyRenderCount = 0;
    for (const op of operations) {
      const result = renderOne(op, { ...options, allowFullRender: false }, adapters);
      if (!result.dirtyRender) {
        if (options.allowFullRender === false) {
          return { fullRender: false, dirtyRender: dirtyRenderCount > 0, dirtyRenderCount, skippedFullRender: true };
        }
        adapters.renderFull({ ...options, operation: op, fit: Boolean(options.fit) });
        return { fullRender: true, dirtyRender: dirtyRenderCount > 0, dirtyRenderCount };
      }
      dirtyRenderCount += 1;
    }
    return { fullRender: false, dirtyRender: dirtyRenderCount > 0, dirtyRenderCount };
  }

  return {
    createPostOperationRenderPolicy,
    renderOne,
    renderMany,
  };
});
