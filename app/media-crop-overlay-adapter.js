(function initMediaCropOverlayAdapterModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = moduleValue;
  root.TOMCMediaCropOverlayAdapter = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createMediaCropOverlayAdapterModule(root) {
  function defaultEscapeAttr(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function createMediaCropOverlayAdapter(config = {}) {
    const doc = config.document || root.document;
    const overlay = config.overlay || null;
    const resetButton = config.resetButton || null;
    const viewportRectFromWorldRect = typeof config.viewportRectFromWorldRect === "function"
      ? config.viewportRectFromWorldRect
      : (rect) => ({ left: rect?.x || 0, top: rect?.y || 0, width: rect?.width || 1, height: rect?.height || 1 });
    const normalizeCrop = typeof config.normalizeCrop === "function" ? config.normalizeCrop : (crop) => crop || { x: 0, y: 0, w: 1, h: 1 };
    const formatCrop = typeof config.formatCrop === "function" ? config.formatCrop : (crop) => `${crop.x},${crop.y},${crop.w},${crop.h}`;
    const cropToMediaStyle = typeof config.cropToMediaStyle === "function" ? config.cropToMediaStyle : () => "";
    const cropVisualRectFromOriginal = typeof config.cropVisualRectFromOriginal === "function" ? config.cropVisualRectFromOriginal : () => null;
    const resolveMediaSrc = typeof config.resolveMediaSrc === "function" ? config.resolveMediaSrc : (src) => ({ src, type: "" });
    const escapeAttr = typeof config.escapeAttr === "function" ? config.escapeAttr : defaultEscapeAttr;
    const queryNodeElement = typeof config.queryNodeElement === "function"
      ? config.queryNodeElement
      : (nodeId) => doc?.querySelector?.(`[data-node-id="${root.CSS?.escape ? root.CSS.escape(nodeId) : nodeId}"]`) || null;
    const queryMediaElement = typeof config.queryMediaElement === "function"
      ? config.queryMediaElement
      : (nodeId) => doc?.querySelector?.(
        `[data-node-id="${root.CSS?.escape ? root.CSS.escape(nodeId) : nodeId}"] .media-crop-render > img, ` +
        `[data-node-id="${root.CSS?.escape ? root.CSS.escape(nodeId) : nodeId}"] .media-crop-render > video`,
      ) || null;
    const queryEditingNodes = typeof config.queryEditingNodes === "function"
      ? config.queryEditingNodes
      : () => [...(doc?.querySelectorAll?.(".media-node.crop-editing") || [])];

    function overlayElement(selector) {
      return overlay?.querySelector?.(selector) || null;
    }

    function hideOverlay() {
      if (overlay) overlay.hidden = true;
    }

    function syncOriginalPreview(node) {
      const preview = overlayElement(".crop-original-preview");
      if (!preview || !node) return;
      const src = node.src || "";
      const media = resolveMediaSrc(src);
      const type = /\.(mp4|webm)$/i.test(src) || /^video\//.test(media.type || "") ? "video" : "image";
      if (preview.dataset.src === media.src && preview.dataset.type === type) return;
      preview.dataset.src = media.src;
      preview.dataset.type = type;
      preview.innerHTML =
        type === "video"
          ? `<video src="${escapeAttr(media.src)}" autoplay muted loop playsinline></video>`
          : `<img src="${escapeAttr(media.src)}" alt="${escapeAttr(node.id)} original" />`;
    }

    function clearOriginalPreview() {
      const preview = overlayElement(".crop-original-preview");
      if (!preview) return;
      preview.innerHTML = "";
      delete preview.dataset.src;
      delete preview.dataset.type;
    }

    function clearEditingNodes(exceptNodeId = null) {
      queryEditingNodes().forEach((node) => {
        if (exceptNodeId && node.dataset.nodeId === exceptNodeId) return;
        node.classList.remove("crop-editing");
      });
    }

    function markEditingNode(nodeId) {
      clearEditingNodes(nodeId);
      queryNodeElement(nodeId)?.classList.add("crop-editing");
    }

    function setPanning(nodeId, active) {
      const element = queryNodeElement(nodeId);
      if (!element) return;
      if (active) element.classList.add("crop-panning");
      else element.classList.remove("crop-panning");
    }

    function renderOverlay(input = {}) {
      const { node, crop: cropInput, original } = input;
      if (!overlay || !node || !original) {
        hideOverlay();
        return false;
      }
      const nodeRect = viewportRectFromWorldRect(original);
      const crop = normalizeCrop(cropInput);
      overlay.hidden = false;
      overlay.style.left = `${nodeRect.left}px`;
      overlay.style.top = `${nodeRect.top}px`;
      overlay.style.width = `${nodeRect.width}px`;
      overlay.style.height = `${nodeRect.height}px`;
      syncOriginalPreview(node);
      markEditingNode(node.id);

      const frame = overlayElement(".crop-frame");
      const left = crop.x * nodeRect.width;
      const top = crop.y * nodeRect.height;
      const width = crop.w * nodeRect.width;
      const height = crop.h * nodeRect.height;
      if (frame) {
        frame.style.left = `${left}px`;
        frame.style.top = `${top}px`;
        frame.style.width = `${width}px`;
        frame.style.height = `${height}px`;
      }

      const topMask = overlayElement(".crop-top");
      const bottomMask = overlayElement(".crop-bottom");
      const leftMask = overlayElement(".crop-left");
      const rightMask = overlayElement(".crop-right");
      if (topMask) topMask.style.cssText = `left:0;top:0;width:100%;height:${top}px`;
      if (bottomMask) bottomMask.style.cssText = `left:0;top:${top + height}px;width:100%;height:${nodeRect.height - top - height}px`;
      if (leftMask) leftMask.style.cssText = `left:0;top:${top}px;width:${left}px;height:${height}px`;
      if (rightMask) rightMask.style.cssText = `left:${left + width}px;top:${top}px;width:${nodeRect.width - left - width}px;height:${height}px`;
      if (resetButton) resetButton.hidden = formatCrop(crop) === "0,0,1,1";
      return true;
    }

    function applyCrop(nodeId, crop) {
      const media = queryMediaElement(nodeId);
      if (!media) return false;
      media.setAttribute("style", cropToMediaStyle(crop));
      return true;
    }

    function applyCropPreview(nodeId, original, crop) {
      const target = queryNodeElement(nodeId);
      if (!target) return false;
      const rect = cropVisualRectFromOriginal(original, crop);
      if (!rect) return false;
      target.style.left = `${rect.x}px`;
      target.style.top = `${rect.y}px`;
      target.style.width = `${rect.width}px`;
      target.style.height = `${rect.height}px`;
      applyCrop(nodeId, crop);
      return true;
    }

    return {
      hideOverlay,
      renderOverlay,
      applyCrop,
      applyCropPreview,
      syncOriginalPreview,
      clearOriginalPreview,
      markEditingNode,
      clearEditingNodes,
      setPanning,
    };
  }

  return { createMediaCropOverlayAdapter };
});
