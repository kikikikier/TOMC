(function initMediaCropStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCMediaCropState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createMediaCropStateModule() {
  const DEFAULT_CROP = Object.freeze({ x: 0, y: 0, w: 1, h: 1 });

  function finiteNumber(value, fallback) {
    const next = Number(value);
    return Number.isFinite(next) ? next : fallback;
  }

  function normalizeCrop(crop) {
    return {
      x: finiteNumber(crop?.x, DEFAULT_CROP.x),
      y: finiteNumber(crop?.y, DEFAULT_CROP.y),
      w: finiteNumber(crop?.w, DEFAULT_CROP.w),
      h: finiteNumber(crop?.h, DEFAULT_CROP.h),
    };
  }

  function normalizeRect(rect) {
    if (!rect) return null;
    return {
      x: finiteNumber(rect.x, 0),
      y: finiteNumber(rect.y, 0),
      width: finiteNumber(rect.width, 0),
      height: finiteNumber(rect.height, 0),
    };
  }

  function cloneCrop(crop) {
    return crop ? { x: crop.x, y: crop.y, w: crop.w, h: crop.h } : null;
  }

  function cloneRect(rect) {
    return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
  }

  function cloneCropMode(mode) {
    if (!mode) return null;
    return {
      nodeId: mode.nodeId,
      crop: cloneCrop(mode.crop),
      original: cloneRect(mode.original),
    };
  }

  function snapshotFrom(mode, resizeSession, panSession) {
    return {
      active: Boolean(mode),
      nodeId: mode?.nodeId || null,
      hasResize: Boolean(resizeSession),
      hasPan: Boolean(panSession),
      crop: cloneCrop(mode?.crop),
      original: cloneRect(mode?.original),
    };
  }

  function createMediaCropState() {
    let cropMode = null;
    let resizeSession = null;
    let panSession = null;

    function snapshot() {
      return snapshotFrom(cropMode, resizeSession, panSession);
    }

    function enter(input = {}) {
      const nodeId = String(input.nodeId || "").trim();
      if (!nodeId) {
        cropMode = null;
        resizeSession = null;
        panSession = null;
        return snapshot();
      }
      cropMode = {
        nodeId,
        crop: normalizeCrop(input.crop),
        original: normalizeRect(input.original),
      };
      resizeSession = null;
      panSession = null;
      return snapshot();
    }

    function exit() {
      const hadActive = Boolean(cropMode);
      const hadResize = Boolean(resizeSession);
      const hadPan = Boolean(panSession);
      cropMode = null;
      resizeSession = null;
      panSession = null;
      return { hadActive, hadResize, hadPan };
    }

    function readCropMode() {
      return cloneCropMode(cropMode);
    }

    function isActiveForNode(nodeId) {
      return Boolean(cropMode && cropMode.nodeId === String(nodeId || ""));
    }

    function startResize(session) {
      resizeSession = session || null;
      return snapshot();
    }

    function readResize() {
      return resizeSession;
    }

    function updateResize(session, crop) {
      resizeSession = session || null;
      if (cropMode && crop) cropMode.crop = normalizeCrop(crop);
      return snapshot();
    }

    function clearResize() {
      const hadResize = Boolean(resizeSession);
      resizeSession = null;
      return { hadResize };
    }

    function startPan(session) {
      panSession = session || null;
      return snapshot();
    }

    function readPan() {
      return panSession;
    }

    function updatePan(session) {
      panSession = session || null;
      return snapshot();
    }

    function clearPan() {
      const hadPan = Boolean(panSession);
      panSession = null;
      return { hadPan };
    }

    return {
      enter,
      exit,
      readCropMode,
      isActiveForNode,
      startResize,
      readResize,
      updateResize,
      clearResize,
      startPan,
      readPan,
      updatePan,
      clearPan,
      snapshot,
    };
  }

  return { createMediaCropState, normalizeCrop, normalizeRect };
});
