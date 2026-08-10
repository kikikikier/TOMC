(function initInteractionControllerModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCInteractionController = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createInteractionControllerModule() {
  const boardToolHotkeys = Object.freeze({
    KeyV: "select",
    KeyN: "note",
    KeyT: "text",
    KeyB: "ink",
    KeyM: "math",
    KeyC: "comment",
    KeyI: "media",
    KeyP: "plugins",
  });

  const boardToolShiftHotkeys = Object.freeze({
    KeyT: "table",
    KeyF: "frame",
    KeyX: "connections",
  });
  const DOM_DELTA_PIXEL = 0;
  const DOM_DELTA_LINE = 1;
  const DOM_DELTA_PAGE = 2;

  function boardToolShortcutFromEvent(event) {
    if (!event || event.ctrlKey || event.metaKey || event.altKey) return null;
    const code = String(event.code || "");
    if (event.shiftKey) return boardToolShiftHotkeys[code] || null;
    return boardToolHotkeys[code] || null;
  }

  function modifierKeyFromEvent(eventOrKey = {}) {
    if (typeof eventOrKey === "string") return normalizeModifierKey(eventOrKey);
    const code = String(eventOrKey?.code || "");
    if (code.startsWith("Key")) return normalizeModifierKey(code.slice(3));
    if (code.startsWith("Digit")) return normalizeModifierKey(code.slice(5));
    return normalizeModifierKey(eventOrKey?.key);
  }

  function normalizeModifierKey(key) {
    const value = String(key || "").toLowerCase();
    const aliases = {
      "\u0444": "a",
      "\u0438": "b",
      "\u0441": "c",
      "\u0432": "d",
      "\u0448": "i",
      "\u043b": "k",
      "\u044c": "m",
      "\u0442": "n",
      "\u043c": "v",
      "\u0447": "x",
      "\u043d": "y",
      "\u044f": "z",
    };
    return aliases[value] || value;
  }

  function createModifierKeyState() {
    const pressedKeys = new Set();

    function press(event) {
      const key = modifierKeyFromEvent(event);
      if (!key) return { key, changed: false, pressed: false };
      const changed = !pressedKeys.has(key);
      pressedKeys.add(key);
      return { key, changed, pressed: true };
    }

    function release(event) {
      const key = modifierKeyFromEvent(event);
      const changed = Boolean(key && pressedKeys.delete(key));
      return { key, changed, pressed: false };
    }

    function isPressed(key) {
      return pressedKeys.has(modifierKeyFromEvent(key));
    }

    function clear() {
      const changed = pressedKeys.size > 0;
      pressedKeys.clear();
      return { changed };
    }

    function snapshot() {
      return [...pressedKeys].sort();
    }

    function classState() {
      return {
        altModifier: isPressed("alt"),
        cropPanModifier: isPressed("y"),
      };
    }

    return {
      keyFromEvent: modifierKeyFromEvent,
      press,
      release,
      isPressed,
      clear,
      snapshot,
      classState,
    };
  }

  function activeToolName(state = {}) {
    if (state.shapeTool) return `shape:${state.shapeTool}`;
    if (state.objectTool) return `object:${state.objectTool}`;
    if (state.inkTool) return "ink";
    if (state.latexDrawTool) return "latex";
    if (state.noteTool) return "note";
    if (state.commentTool) return "comment";
    if (state.textTool) return "text";
    if (state.votingMode) return "vote";
    if (state.createWheel) return "create-wheel";
    return "select";
  }

  function pointerToolActive(state = {}) {
    return activeToolName(state) === "select";
  }

  function pointerToolOwnerForEvent(state = {}, event = {}) {
    const button = Number(event.button);
    const inkBrushSizeGesture = Boolean(state.inkTool && event.altKey && button === 2);
    if (button !== 0 && !inkBrushSizeGesture) return null;
    if (state.shapeTool) return "shape";
    if (state.inkTool) return "ink";
    if (state.noteTool) return "note";
    if (state.textTool) return "text";
    if (state.commentTool) return "comment";
    if (state.objectTool) return "object";
    return null;
  }

  function nodePointerDownIntent(input = {}) {
    if (input.boardLink) return { action: "ignore", reason: "board-link" };
    const button = Math.trunc(Number(input.button));
    if (input.boardReadOnly) {
      return button === 1 || button === 2 ? { action: "pan" } : { action: "ignore", reason: "read-only" };
    }
    if (input.activeToolOwner) return { action: "active-tool", owner: String(input.activeToolOwner) };
    if (button === 1 || button === 2) return { action: "pan" };
    if (button !== 0) return { action: "ignore", reason: "button" };
    if (input.contentEditable) return { action: "ignore", reason: "content-editable" };
    if (input.shiftSelect) return { action: "shift-select" };
    if (input.assignmentOnlyCandidate) return { action: "assignment-only" };
    return { action: "drag" };
  }

  function shiftMultiSelectCaptureIntent(input = {}) {
    if (!input.shiftSelect) return { action: "ignore", reason: "modifier" };
    const button = Math.trunc(Number(input.button));
    if (button !== 0) return { action: "ignore", reason: "button" };
    if (!input.viewportContainsTarget) return { action: "ignore", reason: "outside-viewport" };
    if (input.blockedTarget) return { action: "ignore", reason: "blocked-target" };
    const nodeId = String(input.nodeId || "");
    if (!nodeId) return { action: "ignore", reason: "no-node" };
    if (input.frameInterior) return { action: "suppress-frame-interior" };
    return { action: "toggle-node", nodeId };
  }

  function finiteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function clampNumber(value, min, max) {
    return Math.min(max, Math.max(min, finiteNumber(value)));
  }

  function roundBrushSize(value) {
    return Math.round(finiteNumber(value) * 100) / 100;
  }

  function roundCoord(value) {
    return Math.round(finiteNumber(value));
  }

  function pointFromInput(point = {}) {
    return {
      x: finiteNumber(point.x),
      y: finiteNumber(point.y),
    };
  }

  function normalizedRect(start, end) {
    const a = pointFromInput(start);
    const b = pointFromInput(end);
    return {
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(b.x - a.x),
      height: Math.abs(b.y - a.y),
      rotate: 0,
    };
  }

  function viewportWheelDelta(input = {}, options = {}) {
    const lineSize = Math.max(1, finiteNumber(options.lineSize, 16));
    const pageSize = Math.max(1, finiteNumber(options.pageSize, 800));
    const deltaMode = Math.trunc(finiteNumber(input.deltaMode, DOM_DELTA_PIXEL));
    const factor = deltaMode === DOM_DELTA_LINE ? lineSize : deltaMode === DOM_DELTA_PAGE ? pageSize : 1;
    return {
      x: finiteNumber(input.deltaX) * factor,
      y: finiteNumber(input.deltaY) * factor,
    };
  }

  function viewportWheelIntent(input = {}, state = {}, options = {}) {
    if (input.ctrlKey || input.metaKey) return "zoom";
    if (input.shiftKey) return "pan";
    const delta = viewportWheelDelta(input, options);
    const absX = Math.abs(delta.x);
    const absY = Math.abs(delta.y);
    if (absX >= 0.5) return "pan";
    const legacyWheelDeltaY = Math.abs(finiteNumber(input.wheelDeltaY));
    if (legacyWheelDeltaY && Math.abs(legacyWheelDeltaY % 120) < 0.01) return "zoom";
    const deltaMode = Math.trunc(finiteNumber(input.deltaMode, DOM_DELTA_PIXEL));
    if (deltaMode !== DOM_DELTA_PIXEL) return "zoom";
    const lastEventAgeMs = Number.isFinite(Number(state.lastEventAgeMs))
      ? Number(state.lastEventAgeMs)
      : finiteNumber(state.nowMs, 0) - finiteNumber(state.lastEventAtMs, -Infinity);
    const isBurst = lastEventAgeMs < 80;
    const hasFractionalDelta = Math.abs(finiteNumber(input.deltaY) % 1) > 0.01;
    const smallPixelDelta = absY > 0 && absY < 80;
    if (!hasFractionalDelta && absY >= 80) return "zoom";
    if (smallPixelDelta || hasFractionalDelta || (isBurst && state.lastIntent === "pan" && absY < 120)) return "pan";
    return "zoom";
  }

  function viewportWheelPanDelta(input = {}, options = {}) {
    const delta = viewportWheelDelta(input, options);
    let deltaX = delta.x;
    let deltaY = delta.y;
    if (input.shiftKey && Math.abs(deltaX) < 0.5) {
      deltaX = deltaY;
      deltaY = 0;
    }
    return { deltaX, deltaY };
  }

  function viewportWheelZoomFactor(input = {}, options = {}) {
    const delta = viewportWheelDelta(input, options);
    const isTouchpadPinch = Boolean((input.ctrlKey || input.metaKey) && Math.trunc(finiteNumber(input.deltaMode, DOM_DELTA_PIXEL)) === DOM_DELTA_PIXEL);
    const sensitivity = isTouchpadPinch
      ? finiteNumber(options.touchpadPinchZoomSensitivity, 0.0075)
      : finiteNumber(options.wheelZoomSensitivity, 0.0015);
    const maxStep = isTouchpadPinch
      ? finiteNumber(options.touchpadPinchZoomMaxStep, 0.42)
      : finiteNumber(options.wheelZoomMaxStep, 0.5);
    return Math.exp(clampNumber(-delta.y * sensitivity, -maxStep, maxStep));
  }

  function cleanIdList(values) {
    return Array.isArray(values) ? values.map((value) => String(value || "")).filter(Boolean) : [];
  }

  function nodePositionSnapshot(node) {
    if (!node?.id) return null;
    return {
      id: String(node.id),
      x: finiteNumber(node.x),
      y: finiteNumber(node.y),
    };
  }

  function startNodeDragSession(input = {}) {
    const node = input.node || null;
    const moving = Array.isArray(input.moving) ? input.moving.filter(Boolean) : [];
    const movingIds = cleanIdList(input.movingIds);
    const allMovingIds = cleanIdList(input.allMovingIds?.length ? input.allMovingIds : moving.map((item) => item?.id));
    const frameCompanionIds = cleanIdList(input.frameCompanionIds);
    const attachedCommentIds = cleanIdList(input.attachedCommentIds);
    const preserved = (Array.isArray(input.preserved) ? input.preserved : [])
      .map(nodePositionSnapshot)
      .filter(Boolean);
    const startNodes = moving.length ? moving : (node?.id ? [node] : []);
    return {
      node,
      moving,
      movingIds,
      allMovingIds,
      frameCompanionIds,
      attachedCommentIds,
      preserved,
      startClientX: finiteNumber(input.clientX),
      startClientY: finiteNumber(input.clientY),
      currentDx: 0,
      currentDy: 0,
      axisLock: null,
      starts: new Map(
        startNodes
          .map(nodePositionSnapshot)
          .filter(Boolean)
          .map((item) => [item.id, { x: item.x, y: item.y }]),
      ),
      elementById: new Map(),
      duplicatedFromAlt: Boolean(input.duplicatedFromAlt),
      assignmentMode: Boolean(input.assignmentMode),
      assignmentOnly: Boolean(input.assignmentOnly),
      assignmentTarget: input.assignmentTarget || null,
      historyBatched: Boolean(input.historyBatched),
    };
  }

  function updateNodeDragDeltaSession(session = {}, input = {}) {
    const scale = Math.max(0.05, finiteNumber(input.scale, 1) || 1);
    let dx = (finiteNumber(input.clientX, session.startClientX) - finiteNumber(session.startClientX)) / scale;
    let dy = (finiteNumber(input.clientY, session.startClientY) - finiteNumber(session.startClientY)) / scale;
    const axisConstrained = Boolean(input.axisConstrained);
    let axisLock = session.axisLock === "x" || session.axisLock === "y" ? session.axisLock : null;
    if (axisConstrained && Math.hypot(dx, dy) > 2) {
      axisLock = axisLock || (Math.abs(dx) >= Math.abs(dy) ? "x" : "y");
      if (axisLock === "x") dy = 0;
      else dx = 0;
    } else if (!axisConstrained) {
      axisLock = null;
    }
    return {
      session: {
        ...session,
        axisLock,
      },
      dx,
      dy,
      axisConstrained,
    };
  }

  function nodeDragStartFor(starts, id) {
    if (!starts || !id) return null;
    if (typeof starts.get === "function") return starts.get(id) || null;
    return starts[id] || null;
  }

  function nodeDragStartBounds(session = {}) {
    const moving = Array.isArray(session.moving) ? session.moving : [];
    if (!moving.length) return { x: 0, y: 0, width: 1, height: 1 };
    const rects = moving
      .map((node) => {
        const start = nodeDragStartFor(session.starts, node?.id);
        if (!start) return null;
        return {
          x: finiteNumber(start.x),
          y: finiteNumber(start.y),
          width: Math.max(1, finiteNumber(node.width, 1) || 1),
          height: Math.max(1, finiteNumber(node.height, 1) || 1),
        };
      })
      .filter(Boolean);
    if (!rects.length) return { x: 0, y: 0, width: 1, height: 1 };
    const left = Math.min(...rects.map((rect) => rect.x));
    const top = Math.min(...rects.map((rect) => rect.y));
    const right = Math.max(...rects.map((rect) => rect.x + rect.width));
    const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
    return {
      x: left,
      y: top,
      width: Math.max(1, right - left),
      height: Math.max(1, bottom - top),
    };
  }

  function snapRectFromInput(rect = {}) {
    return {
      x: finiteNumber(rect.x),
      y: finiteNumber(rect.y),
      width: Math.max(1, finiteNumber(rect.width, 1) || 1),
      height: Math.max(1, finiteNumber(rect.height, 1) || 1),
    };
  }

  function objectSnapAxes(rect = {}) {
    const normalized = snapRectFromInput(rect);
    return {
      x: [
        { key: "left", value: normalized.x },
        { key: "center", value: normalized.x + normalized.width / 2 },
        { key: "right", value: normalized.x + normalized.width },
      ],
      y: [
        { key: "top", value: normalized.y },
        { key: "middle", value: normalized.y + normalized.height / 2 },
        { key: "bottom", value: normalized.y + normalized.height },
      ],
    };
  }

  function resolveObjectSnapDelta(input = {}) {
    let dx = finiteNumber(input.dx);
    let dy = finiteNumber(input.dy);
    const threshold = Math.max(0, finiteNumber(input.threshold));
    const startRect = snapRectFromInput(input.startRect);
    const proposed = {
      x: startRect.x + dx,
      y: startRect.y + dy,
      width: startRect.width,
      height: startRect.height,
    };
    const movingAxes = objectSnapAxes(proposed);
    const axisLock = input.axisLock === "x" || input.axisLock === "y" ? input.axisLock : null;
    const allowX = !axisLock || axisLock === "x";
    const allowY = !axisLock || axisLock === "y";
    const movingIdSet = new Set(cleanIdList(input.movingIds));
    let bestX = null;
    let bestY = null;
    (Array.isArray(input.candidates) ? input.candidates : []).forEach((candidate) => {
      if (!candidate || candidate.type === "origin") return;
      const id = String(candidate.id || "");
      if (id && movingIdSet.has(id)) return;
      const candidateAxes = objectSnapAxes(candidate.rect || candidate);
      if (allowX) {
        movingAxes.x.forEach((movingAxis) => {
          candidateAxes.x.forEach((targetAxis) => {
            const delta = targetAxis.value - movingAxis.value;
            const distance = Math.abs(delta);
            if (distance <= threshold && (!bestX || distance < bestX.distance)) {
              bestX = { distance, delta, value: targetAxis.value };
            }
          });
        });
      }
      if (allowY) {
        movingAxes.y.forEach((movingAxis) => {
          candidateAxes.y.forEach((targetAxis) => {
            const delta = targetAxis.value - movingAxis.value;
            const distance = Math.abs(delta);
            if (distance <= threshold && (!bestY || distance < bestY.distance)) {
              bestY = { distance, delta, value: targetAxis.value };
            }
          });
        });
      }
    });
    const guides = [];
    if (bestX) {
      dx = roundCoord(dx + bestX.delta);
      guides.push({ orientation: "vertical", value: bestX.value });
    }
    if (bestY) {
      dy = roundCoord(dy + bestY.delta);
      guides.push({ orientation: "horizontal", value: bestY.value });
    }
    return { dx, dy, guides };
  }

  function finishNodeDragSession(session = {}, input = {}) {
    const dx = finiteNumber(input.dx, session.currentDx);
    const dy = finiteNumber(input.dy, session.currentDy);
    if (input.cancelled) {
      return {
        dx,
        dy,
        moves: [],
        duplicateDelta: null,
        assignment: null,
        changed: false,
        cancelled: true,
      };
    }
    const movingIds = Array.isArray(session.movingIds) ? session.movingIds : [];
    const movingIdSet = new Set(movingIds);
    const attachedCommentIdSet = new Set(Array.isArray(session.attachedCommentIds) ? session.attachedCommentIds : []);
    const moves = [];
    let duplicateDelta = null;
    (Array.isArray(session.moving) ? session.moving : []).forEach((item) => {
      if (!item?.id) return;
      if (attachedCommentIdSet.has(item.id) && !movingIdSet.has(item.id)) return;
      const start = nodeDragStartFor(session.starts, item.id);
      if (!start) return;
      const previousX = finiteNumber(start.x);
      const previousY = finiteNumber(start.y);
      const x = roundCoord(previousX + dx);
      const y = roundCoord(previousY + dy);
      if (x === roundCoord(previousX) && y === roundCoord(previousY)) return;
      if (session.duplicatedFromAlt && !duplicateDelta) duplicateDelta = { x: x - previousX, y: y - previousY };
      moves.push({
        objectId: item.id,
        previousX,
        previousY,
        x,
        y,
      });
    });
    const assignmentTarget = session.assignmentTarget || null;
    const nodeId = session.node?.id || "";
    return {
      dx,
      dy,
      moves,
      duplicateDelta,
      assignment: session.assignmentMode && assignmentTarget && nodeId
        ? { nodeId, target: assignmentTarget }
        : null,
      changed: moves.length > 0,
    };
  }

  function rectFromNode(node = {}) {
    return {
      x: roundCoord(node.x),
      y: roundCoord(node.y),
      width: Math.max(1, roundCoord(node.width)),
      height: Math.max(1, roundCoord(node.height)),
    };
  }

  function startShapeResizeSession(input = {}) {
    const node = input.node || {};
    const rect = rectFromNode(node);
    return {
      node,
      handle: String(input.handle || ""),
      startClientX: finiteNumber(input.clientX),
      startClientY: finiteNumber(input.clientY),
      startX: rect.x,
      startY: rect.y,
      startWidth: rect.width,
      startHeight: rect.height,
      currentRect: rect,
    };
  }

  function updateShapeResizeSession(session = {}, input = {}) {
    if (!session) return null;
    const scale = Math.max(0.05, finiteNumber(input.scale, 1) || 1);
    const minSize = Math.max(1, finiteNumber(input.minSize, 32));
    const dx = (finiteNumber(input.clientX, session.startClientX) - finiteNumber(session.startClientX)) / scale;
    const dy = (finiteNumber(input.clientY, session.startClientY) - finiteNumber(session.startClientY)) / scale;
    const handle = String(session.handle || "");
    let left = finiteNumber(session.startX);
    let top = finiteNumber(session.startY);
    let right = left + Math.max(1, finiteNumber(session.startWidth, 1));
    let bottom = top + Math.max(1, finiteNumber(session.startHeight, 1));

    if (handle.includes("e")) right += dx;
    if (handle.includes("s")) bottom += dy;
    if (handle.includes("w")) left += dx;
    if (handle.includes("n")) top += dy;

    if (right - left < minSize) {
      if (handle.includes("w") && !handle.includes("e")) left = right - minSize;
      else right = left + minSize;
    }
    if (bottom - top < minSize) {
      if (handle.includes("n") && !handle.includes("s")) top = bottom - minSize;
      else bottom = top + minSize;
    }

    const rect = {
      x: roundCoord(left),
      y: roundCoord(top),
      width: Math.max(1, roundCoord(right - left)),
      height: Math.max(1, roundCoord(bottom - top)),
    };
    return {
      session: {
        ...session,
        currentRect: rect,
      },
      rect,
    };
  }

  function finishShapeResizeSession(session = {}, input = {}) {
    const previous = {
      x: roundCoord(session.startX),
      y: roundCoord(session.startY),
      width: Math.max(1, roundCoord(session.startWidth)),
      height: Math.max(1, roundCoord(session.startHeight)),
    };
    const rectInput = input.rect || session.currentRect || previous;
    const rect = {
      x: roundCoord(rectInput.x),
      y: roundCoord(rectInput.y),
      width: Math.max(1, roundCoord(rectInput.width)),
      height: Math.max(1, roundCoord(rectInput.height)),
    };
    const objectId = String(session.node?.id || input.objectId || "");
    const changed = Boolean(
      !input.cancelled &&
      objectId &&
      (
        previous.x !== rect.x ||
        previous.y !== rect.y ||
        previous.width !== rect.width ||
        previous.height !== rect.height
      ),
    );
    return {
      previous,
      rect,
      operation: changed
        ? {
            type: "object.resize",
            objectId,
            previous,
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          }
        : null,
      changed,
    };
  }

  function pointerAngleDegreesFromInput(input = {}, center = {}) {
    return Math.atan2(
      finiteNumber(input.clientY, input.y) - finiteNumber(center.y),
      finiteNumber(input.clientX, input.x) - finiteNumber(center.x),
    ) * (180 / Math.PI);
  }

  function normalizeAngleDelta(angle) {
    let next = finiteNumber(angle);
    while (next > 180) next -= 360;
    while (next < -180) next += 360;
    return next;
  }

  function startObjectRotateSession(input = {}) {
    const node = input.node || {};
    const center = pointFromInput(input.center);
    const startPointerAngle = pointerAngleDegreesFromInput(input, center);
    const startRotation = finiteNumber(input.startRotation, node.rotate || 0);
    return {
      node,
      center,
      startPointerAngle,
      startRotation,
      currentRotation: startRotation,
    };
  }

  function updateObjectRotateSession(session = {}, input = {}) {
    if (!session) return null;
    const center = pointFromInput(session.center);
    const angle = pointerAngleDegreesFromInput(input, center);
    const delta = normalizeAngleDelta(angle - finiteNumber(session.startPointerAngle));
    const raw = finiteNumber(session.startRotation) + delta;
    const increment = Math.max(1, finiteNumber(input.snapIncrement, 15));
    const rotate = input.snapToIncrement
      ? Math.round(raw / increment) * increment
      : roundCoord(raw);
    return {
      session: {
        ...session,
        currentRotation: rotate,
      },
      rotate,
    };
  }

  function finishObjectRotateSession(session = {}, input = {}) {
    const previous = { rotate: roundCoord(session.startRotation) };
    const rotate = roundCoord(input.rotate ?? session.currentRotation ?? session.startRotation);
    const objectId = String(session.node?.id || input.objectId || "");
    const changed = Boolean(!input.cancelled && objectId && previous.rotate !== rotate);
    return {
      previous,
      rotate,
      operation: changed
        ? {
            type: "object.rotate",
            objectId,
            previous,
            rotate,
          }
        : null,
      changed,
      ...(input.cancelled ? { cancelled: true } : null),
    };
  }

  function roundCropValue(value) {
    return Math.round(finiteNumber(value) * 1e12) / 1e12;
  }

  function normalizeMediaCrop(crop = {}, options = {}) {
    const minSize = Math.max(0.001, Math.min(1, finiteNumber(options.minSize, 0.05)));
    const x = roundCropValue(Math.min(1 - minSize, Math.max(0, finiteNumber(crop.x))));
    const y = roundCropValue(Math.min(1 - minSize, Math.max(0, finiteNumber(crop.y))));
    const w = roundCropValue(Math.min(1 - x, Math.max(minSize, finiteNumber(crop.w, 1))));
    const h = roundCropValue(Math.min(1 - y, Math.max(minSize, finiteNumber(crop.h, 1))));
    return { x, y, w, h };
  }

  function rectFromOriginalMediaCrop(original = {}, crop = {}) {
    const rect = {
      x: finiteNumber(original.x),
      y: finiteNumber(original.y),
      width: Math.max(24, finiteNumber(original.width, 24)),
      height: Math.max(24, finiteNumber(original.height, 24)),
    };
    const nextCrop = normalizeMediaCrop(crop);
    return {
      x: roundCoord(rect.x + rect.width * nextCrop.x),
      y: roundCoord(rect.y + rect.height * nextCrop.y),
      width: Math.max(24, roundCoord(rect.width * nextCrop.w)),
      height: Math.max(24, roundCoord(rect.height * nextCrop.h)),
    };
  }

  function mediaCropSignature(crop = {}) {
    const next = normalizeMediaCrop(crop);
    return [next.x, next.y, next.w, next.h].map((item) => Number(item.toFixed(3))).join(",");
  }

  function mediaCropOriginalRect(input = {}) {
    return {
      x: roundCoord(input.x),
      y: roundCoord(input.y),
      width: Math.max(24, roundCoord(input.width)),
      height: Math.max(24, roundCoord(input.height)),
    };
  }

  function mediaCropNodeRect(node = {}) {
    return {
      x: roundCoord(node.x),
      y: roundCoord(node.y),
      width: Math.max(1, roundCoord(node.width)),
      height: Math.max(1, roundCoord(node.height)),
    };
  }

  function startMediaCropResizeSession(input = {}) {
    const node = input.node || {};
    const startCrop = normalizeMediaCrop(input.crop);
    return {
      node,
      handle: String(input.handle || ""),
      startClientX: finiteNumber(input.clientX),
      startClientY: finiteNumber(input.clientY),
      startCrop,
      currentCrop: startCrop,
      original: mediaCropOriginalRect(input.original),
    };
  }

  function updateMediaCropResizeSession(session = {}, input = {}) {
    if (!session) return null;
    const original = mediaCropOriginalRect(session.original);
    const scale = Math.max(0.05, finiteNumber(input.scale, 1) || 1);
    const dx = (finiteNumber(input.clientX, session.startClientX) - finiteNumber(session.startClientX)) / Math.max(1, original.width * scale);
    const dy = (finiteNumber(input.clientY, session.startClientY) - finiteNumber(session.startClientY)) / Math.max(1, original.height * scale);
    const next = { ...normalizeMediaCrop(session.startCrop) };
    const handle = String(session.handle || "");
    if (handle === "right") next.w += dx;
    if (handle === "bottom") next.h += dy;
    if (handle === "left") {
      next.x += dx;
      next.w -= dx;
    }
    if (handle === "top") {
      next.y += dy;
      next.h -= dy;
    }
    const crop = normalizeMediaCrop(next, { minSize: input.minCropSize });
    const rect = rectFromOriginalMediaCrop(original, crop);
    return {
      session: {
        ...session,
        original,
        currentCrop: crop,
      },
      crop,
      rect,
    };
  }

  function finishMediaCropResizeSession(session = {}, input = {}) {
    const original = mediaCropOriginalRect(session.original);
    const previousNodeRect = mediaCropNodeRect(session.node);
    const previous = {
      crop: normalizeMediaCrop(session.startCrop),
      ...previousNodeRect,
    };
    const crop = normalizeMediaCrop(input.crop || session.currentCrop || session.startCrop);
    const rect = rectFromOriginalMediaCrop(original, crop);
    const objectId = String(session.node?.id || input.objectId || "");
    const changed = Boolean(
      !input.cancelled &&
      objectId &&
      (
        mediaCropSignature(previous.crop) !== mediaCropSignature(crop) ||
        previous.x !== rect.x ||
        previous.y !== rect.y ||
        previous.width !== rect.width ||
        previous.height !== rect.height
      ),
    );
    return {
      previous,
      crop,
      rect,
      operation: changed
        ? {
            type: "media.crop",
            objectId,
            previous,
            crop,
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          }
        : null,
      changed,
      ...(input.cancelled ? { cancelled: true } : null),
    };
  }

  function panMediaCropWindow(startCrop = {}, deltaX = 0, deltaY = 0) {
    const crop = normalizeMediaCrop(startCrop);
    return {
      x: roundCropValue(Math.max(0, Math.min(1 - crop.w, crop.x - finiteNumber(deltaX) * crop.w))),
      y: roundCropValue(Math.max(0, Math.min(1 - crop.h, crop.y - finiteNumber(deltaY) * crop.h))),
      w: crop.w,
      h: crop.h,
    };
  }

  function startMediaCropPanSession(input = {}) {
    const node = input.node || {};
    const startCrop = normalizeMediaCrop(input.crop);
    return {
      node,
      startClientX: finiteNumber(input.clientX),
      startClientY: finiteNumber(input.clientY),
      startCrop,
      crop: startCrop,
    };
  }

  function updateMediaCropPanSession(session = {}, input = {}) {
    if (!session) return null;
    const nodeRect = mediaCropNodeRect(session.node);
    const scale = Math.max(0.05, finiteNumber(input.scale, 1) || 1);
    const deltaX = (finiteNumber(input.clientX, session.startClientX) - finiteNumber(session.startClientX)) / Math.max(1, nodeRect.width * scale);
    const deltaY = (finiteNumber(input.clientY, session.startClientY) - finiteNumber(session.startClientY)) / Math.max(1, nodeRect.height * scale);
    const crop = panMediaCropWindow(session.startCrop, deltaX, deltaY);
    return {
      session: {
        ...session,
        crop,
      },
      crop,
    };
  }

  function finishMediaCropPanSession(session = {}, input = {}) {
    const previous = { crop: normalizeMediaCrop(session.startCrop) };
    const crop = normalizeMediaCrop(input.crop || session.crop || session.startCrop);
    const objectId = String(session.node?.id || input.objectId || "");
    const changed = Boolean(!input.cancelled && objectId && mediaCropSignature(previous.crop) !== mediaCropSignature(crop));
    return {
      previous,
      crop,
      operation: changed
        ? {
            type: "media.crop",
            objectId,
            previous,
            crop,
          }
        : null,
      changed,
      ...(input.cancelled ? { cancelled: true } : null),
    };
  }

  function cleanTrackSizes(sizes) {
    return Array.isArray(sizes) ? sizes.map((size) => roundCoord(size)) : [];
  }

  function trackSizesSignature(sizes) {
    return cleanTrackSizes(sizes).join(",");
  }

  function resizeAdjacentTrackPair(sizes, index, delta, minSize) {
    const next = cleanTrackSizes(sizes);
    const safeIndex = Math.trunc(finiteNumber(index, -1));
    if (!Number.isFinite(next[safeIndex]) || !Number.isFinite(next[safeIndex + 1])) return next;
    const safeMinSize = Math.max(1, roundCoord(minSize));
    const minDelta = safeMinSize - next[safeIndex];
    const maxDelta = next[safeIndex + 1] - safeMinSize;
    const safeDelta = Math.max(minDelta, Math.min(maxDelta, finiteNumber(delta)));
    next[safeIndex] = roundCoord(next[safeIndex] + safeDelta);
    next[safeIndex + 1] = roundCoord(next[safeIndex + 1] - safeDelta);
    return next;
  }

  function startTableTrackResizeSession(input = {}) {
    const axis = input.axis === "row" ? "row" : "col";
    const startSizes = cleanTrackSizes(input.sizes);
    return {
      node: input.node || {},
      axis,
      index: Math.max(0, Math.trunc(finiteNumber(input.index))),
      startClientX: finiteNumber(input.clientX),
      startClientY: finiteNumber(input.clientY),
      startSizes,
      currentSizes: [...startSizes],
      minSize: Math.max(1, roundCoord(input.minSize || (axis === "row" ? 30 : 44))),
    };
  }

  function updateTableTrackResizeSession(session = {}, input = {}) {
    if (!session) return null;
    const scale = Math.max(0.05, finiteNumber(input.scale, 1) || 1);
    const delta = session.axis === "row"
      ? (finiteNumber(input.clientY, session.startClientY) - finiteNumber(session.startClientY)) / scale
      : (finiteNumber(input.clientX, session.startClientX) - finiteNumber(session.startClientX)) / scale;
    const sizes = resizeAdjacentTrackPair(session.startSizes, session.index, delta, session.minSize);
    return {
      session: {
        ...session,
        currentSizes: sizes,
      },
      sizes,
    };
  }

  function tableTrackPreviousForSession(session = {}) {
    const axis = session.axis === "row" ? "row" : "col";
    const previous = {
      width: roundCoord(session.node?.width),
      height: roundCoord(session.node?.height),
    };
    if (axis === "row") previous.rowHeights = cleanTrackSizes(session.startSizes);
    else previous.colWidths = cleanTrackSizes(session.startSizes);
    return previous;
  }

  function finishTableTrackResizeSession(session = {}, input = {}) {
    const axis = session.axis === "row" ? "row" : "col";
    const previous = tableTrackPreviousForSession(session);
    const sizes = cleanTrackSizes(input.sizes || session.currentSizes || session.startSizes);
    const objectId = String(session.node?.id || input.objectId || "");
    const changed = Boolean(
      !input.cancelled &&
      objectId &&
      trackSizesSignature(session.startSizes) !== trackSizesSignature(sizes),
    );
    return {
      previous,
      sizes,
      operation: changed
        ? {
            type: "table.layout.update",
            objectId,
            previous,
            ...(axis === "row" ? { rowHeights: sizes } : { colWidths: sizes }),
          }
        : null,
      changed,
      ...(input.cancelled ? { cancelled: true } : null),
    };
  }

  function marqueeRectFromSession(session) {
    const rect = normalizedRect(session?.start, session?.current);
    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    };
  }

  function startMarqueeSelectionSession(point = {}) {
    const start = pointFromInput(point);
    return {
      start,
      current: start,
    };
  }

  function updateMarqueeSelectionSession(session, point = {}) {
    if (!session) return null;
    return {
      ...session,
      current: pointFromInput(point),
    };
  }

  function marqueeSelectionPreviewSpec(session) {
    if (!session) return null;
    return marqueeRectFromSession(session);
  }

  function rectFromInput(rect = {}) {
    return {
      x: finiteNumber(rect.x),
      y: finiteNumber(rect.y),
      width: Math.max(0, finiteNumber(rect.width)),
      height: Math.max(0, finiteNumber(rect.height)),
    };
  }

  function rectsIntersect(a, b) {
    const first = rectFromInput(a);
    const second = rectFromInput(b);
    return (
      first.x < second.x + second.width &&
      first.x + first.width > second.x &&
      first.y < second.y + second.height &&
      first.y + first.height > second.y
    );
  }

  function finishMarqueeSelectionSession(session, input = {}) {
    const box = marqueeRectFromSession(session);
    const minSize = Math.max(0, finiteNumber(input.minSize, 4));
    if (box.width < minSize && box.height < minSize) {
      return {
        box,
        selectedIds: [],
        cancelled: true,
      };
    }
    const selectedIds = (Array.isArray(input.candidates) ? input.candidates : [])
      .filter((candidate) => candidate?.id && rectsIntersect(box, candidate.rect))
      .map((candidate) => String(candidate.id));
    return {
      box,
      selectedIds,
      cancelled: false,
    };
  }

  function startViewportPanSession(input = {}) {
    const button = Math.trunc(finiteNumber(input.button, -1));
    if (button !== 1 && button !== 2) return null;
    return {
      startClientX: finiteNumber(input.clientX),
      startClientY: finiteNumber(input.clientY),
      startViewX: finiteNumber(input.viewX),
      startViewY: finiteNumber(input.viewY),
      button,
      moved: false,
    };
  }

  function updateViewportPanSession(session, input = {}) {
    if (!session) return null;
    const clientX = finiteNumber(input.clientX, session.startClientX);
    const clientY = finiteNumber(input.clientY, session.startClientY);
    const dx = clientX - finiteNumber(session.startClientX);
    const dy = clientY - finiteNumber(session.startClientY);
    const threshold = Math.max(0, finiteNumber(input.movementThreshold, 3));
    const moved = Boolean(session.moved) || Math.hypot(dx, dy) > threshold;
    const nextSession = {
      ...session,
      moved,
    };
    return {
      session: nextSession,
      view: {
        x: finiteNumber(session.startViewX) + dx,
        y: finiteNumber(session.startViewY) + dy,
      },
    };
  }

  function finishViewportPanSession(session) {
    return {
      hadPan: Boolean(session),
      suppressContextMenu: Boolean(session && session.button === 2 && session.moved),
    };
  }

  function clampBrushSize(value, options = {}) {
    const min = finiteNumber(options.min, 1);
    const max = finiteNumber(options.max, 32);
    return Math.max(min, Math.min(max, roundBrushSize(value)));
  }

  function startBrushSizeDragSession(input = {}) {
    const clientX = finiteNumber(input.clientX);
    const clientY = finiteNumber(input.clientY);
    return {
      startClientX: clientX,
      startClientY: clientY,
      anchorClientX: clientX,
      anchorClientY: clientY,
      startWidth: clampBrushSize(input.startWidth),
      deltaX: 0,
      deltaY: 0,
      pointerLockRequested: Boolean(input.pointerLockRequested),
    };
  }

  function updateBrushSizeDragSession(session, input = {}, options = {}) {
    if (!session) return null;
    const sensitivity = finiteNumber(options.sensitivity, 8) || 8;
    const hasMovement = Number.isFinite(Number(input.movementX)) || Number.isFinite(Number(input.movementY));
    let deltaX = finiteNumber(session.deltaX);
    let deltaY = finiteNumber(session.deltaY);
    if (session.pointerLockRequested && hasMovement) {
      deltaX += finiteNumber(input.movementX);
      deltaY += finiteNumber(input.movementY);
    } else {
      deltaX = finiteNumber(input.clientX, session.startClientX) - finiteNumber(session.startClientX);
      deltaY = finiteNumber(input.clientY, session.startClientY) - finiteNumber(session.startClientY);
    }
    const nextSession = {
      ...session,
      deltaX,
      deltaY,
    };
    const width = clampBrushSize(finiteNumber(session.startWidth, 1) + (deltaX - deltaY) / sensitivity, options);
    return { session: nextSession, width };
  }

  function inkStrokePointsFromInput(points) {
    return Array.isArray(points) ? points.map(pointFromInput) : [];
  }

  function startInkStrokeSession(input = {}) {
    return {
      points: [pointFromInput(input.point)],
    };
  }

  function inkStrokeTotalDistance(points) {
    let distance = 0;
    for (let index = 1; index < points.length; index += 1) {
      distance += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
    }
    return distance;
  }

  function updateInkStrokeSession(session, point, options = {}) {
    if (!session) return null;
    const points = inkStrokePointsFromInput(session.points);
    const nextPoint = pointFromInput(point);
    const threshold = finiteNumber(options.pointThreshold, 2);
    const last = points[points.length - 1];
    const pointAdded = !last || Math.hypot(nextPoint.x - last.x, nextPoint.y - last.y) >= threshold;
    const nextPoints = pointAdded ? [...points, nextPoint] : points;
    return {
      session: {
        ...session,
        points: nextPoints,
      },
      pointAdded,
    };
  }

  function inkStrokeBounds(points, padding = 0) {
    const normalizedPoints = inkStrokePointsFromInput(points);
    if (!normalizedPoints.length) return { x: 0, y: 0, width: 1, height: 1 };
    const xs = normalizedPoints.map((point) => point.x);
    const ys = normalizedPoints.map((point) => point.y);
    const pad = finiteNumber(padding);
    const x = Math.floor(Math.min(...xs) - pad);
    const y = Math.floor(Math.min(...ys) - pad);
    return {
      x,
      y,
      width: Math.max(1, Math.ceil(Math.max(...xs) - x + pad)),
      height: Math.max(1, Math.ceil(Math.max(...ys) - y + pad)),
    };
  }

  function inkStrokePreviewSpec(session, options = {}) {
    if (!session) return null;
    const points = inkStrokePointsFromInput(session.points);
    const bounds = inkStrokeBounds(points, options.padding);
    return {
      bounds,
      localPoints: points.map((point) => ({
        x: roundCoord(point.x - bounds.x),
        y: roundCoord(point.y - bounds.y),
      })),
    };
  }

  function finishInkStrokeSession(session, input = {}, options = {}) {
    if (!session) return { session: null, commit: null };
    let points = inkStrokePointsFromInput(session.points);
    if (input.point) points = [...points, pointFromInput(input.point)];
    const nextSession = { ...session, points };
    const minPoints = Math.max(1, Math.floor(finiteNumber(options.minPoints, 3)));
    const minDistance = finiteNumber(options.minDistance, 4);
    if (points.length < minPoints || inkStrokeTotalDistance(points) < minDistance) {
      return { session: nextSession, commit: null };
    }
    const spec = inkStrokePreviewSpec(nextSession, options);
    return {
      session: nextSession,
      commit: {
        x: spec.bounds.x,
        y: spec.bounds.y,
        width: spec.bounds.width,
        height: spec.bounds.height,
        localPoints: spec.localPoints,
        localText: spec.localPoints.map((point) => `${point.x},${point.y}`).join(" "),
      },
    };
  }

  function startDrawSession(input = {}) {
    const point = pointFromInput(input.point);
    return {
      kind: String(input.kind || ""),
      start: point,
      current: point,
    };
  }

  function updateDrawSession(session, point) {
    if (!session) return null;
    return {
      ...session,
      current: pointFromInput(point),
    };
  }

  function lineShapeSpec(start, end) {
    const a = pointFromInput(start);
    const b = pointFromInput(end);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const width = Math.hypot(dx, dy);
    const height = 36;
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    return {
      x: roundCoord(midX - width / 2),
      y: roundCoord(midY - height / 2),
      width: Math.max(1, width),
      height,
      rotate: Math.atan2(dy, dx) * (180 / Math.PI),
    };
  }

  function shapeDrawPreviewSpec(session = {}) {
    const kind = String(session.kind || "");
    if (kind === "line" || kind === "arrow") return lineShapeSpec(session.start, session.current);
    return normalizedRect(session.start, session.current);
  }

  function shapeDrawCommitSpec(session = {}) {
    const spec = shapeDrawPreviewSpec(session);
    const kind = String(session.kind || "");
    if (kind === "line" || kind === "arrow") {
      if (spec.width < 8) return null;
      return {
        ...spec,
        width: Math.max(8, roundCoord(spec.width)),
        height: Math.max(24, roundCoord(spec.height)),
        rotate: roundCoord(spec.rotate),
      };
    }
    if (spec.width < 8 || spec.height < 8) return null;
    return {
      x: roundCoord(spec.x),
      y: roundCoord(spec.y),
      width: Math.max(8, roundCoord(spec.width)),
      height: Math.max(8, roundCoord(spec.height)),
      rotate: 0,
    };
  }

  function defaultObjectDrawSize(kind) {
    return kind === "table" ? { width: 560, height: 230 } : { width: 640, height: 420 };
  }

  function objectDrawPreviewSpec(session = {}) {
    const rect = normalizedRect(session.start, session.current);
    const dragged = rect.width >= 8 || rect.height >= 8;
    if (dragged) return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
    };
    const defaults = defaultObjectDrawSize(session.kind);
    const start = pointFromInput(session.start);
    return {
      x: start.x - defaults.width / 2,
      y: start.y - defaults.height / 2,
      width: defaults.width,
      height: defaults.height,
    };
  }

  function objectDrawCommitSpec(session = {}) {
    const spec = objectDrawPreviewSpec(session);
    const min = session.kind === "table" ? { width: 180, height: 120 } : { width: 120, height: 80 };
    return {
      x: roundCoord(spec.x),
      y: roundCoord(spec.y),
      width: Math.max(min.width, roundCoord(spec.width)),
      height: Math.max(min.height, roundCoord(spec.height)),
    };
  }

  function connectorTargetFromInput(target = {}) {
    if (!target) return null;
    const targetId = String(target.targetId || target.id || "");
    if (!targetId) return null;
    return {
      targetId,
      toPoint: String(target.toPoint || ""),
      point: pointFromInput(target.point),
    };
  }

  function startConnectorDragSession(input = {}) {
    const fromId = String(input.fromId || "");
    const fromPoint = String(input.fromPoint || "");
    if (!fromId || !fromPoint) return null;
    return {
      fromId,
      fromPoint,
      start: pointFromInput(input.start),
      target: null,
    };
  }

  function updateConnectorDragSession(session, target = null) {
    if (!session) return null;
    return {
      ...session,
      target: connectorTargetFromInput(target),
    };
  }

  function finishConnectorDragSession(session, target = session?.target) {
    if (!session) return { type: "cancel" };
    const nextTarget = connectorTargetFromInput(target);
    if (!nextTarget) {
      return {
        type: "create-wheel",
        connector: {
          fromId: session.fromId,
          fromPoint: session.fromPoint,
          start: pointFromInput(session.start),
        },
      };
    }
    if (nextTarget.targetId === session.fromId) return { type: "cancel" };
    return {
      type: "connect",
      fromId: session.fromId,
      fromPoint: session.fromPoint,
      targetId: nextTarget.targetId,
      toPoint: nextTarget.toPoint,
    };
  }

  function createWheelNoteVariants(options = {}) {
    const variants = options.noteVariants || options.notePalette || [];
    return variants.length ? variants : [{ name: "Yellow", color: "#FFF7AB" }];
  }

  function createWheelPositionedOption(option, radius) {
    const radians = finiteNumber(option.angle) * Math.PI / 180;
    return {
      ...option,
      x: Math.cos(radians) * radius,
      y: Math.sin(radians) * radius,
    };
  }

  function createWheelPrimaryOptions(options = {}) {
    const radius = finiteNumber(options.primaryRadius, 66);
    return [
      { kind: "note", label: "Sticky note", short: "Sticky", icon: "note", color: "#FFF7AB", angle: -135, startAngle: -180, endAngle: -90 },
      { kind: "shape", label: "Shape", short: "Shape", icon: "shape", color: "#D9CCFF", angle: -45, startAngle: -90, endAngle: 0 },
      { kind: "table", label: "Table", short: "Table", icon: "table", color: "#ADE1F7", angle: 45, startAngle: 0, endAngle: 90 },
      { kind: "frame", label: "Frame", short: "Frame", icon: "frame", color: "#C4EDA8", angle: 135, startAngle: 90, endAngle: 180 },
    ].map((option) => createWheelPositionedOption(option, radius));
  }

  function createWheelSecondaryOptions(kind, options = {}) {
    const radius = finiteNumber(options.secondaryRadius, 184);
    if (kind === "shape") {
      return [
        { kind: "shape", variant: "rect", label: "Rectangle", short: "Rect", icon: "rect", color: "#D9CCFF", angle: -84 },
        { kind: "shape", variant: "ellipse", label: "Ellipse", short: "Oval", icon: "ellipse", color: "#C7D2FE", angle: -58 },
        { kind: "shape", variant: "diamond", label: "Diamond", short: "Dia", icon: "diamond", color: "#FBCFE8", angle: -32 },
        { kind: "shape", variant: "arrow", label: "Arrow shape", short: "Arr", icon: "arrow", color: "#BAE6FD", angle: -6 },
      ].map((option) => createWheelPositionedOption(option, radius));
    }
    if (kind === "note") {
      const angles = [-176, -158, -140, -122, -104, -86];
      return createWheelNoteVariants(options).slice(0, angles.length).map((item, index) => createWheelPositionedOption({
        kind: "note",
        variant: item.color,
        label: item.name,
        short: "",
        color: item.color,
        angle: angles[index],
      }, radius));
    }
    return [];
  }

  function createWheelSelectionKey(selection) {
    return `${selection?.kind || ""}:${selection?.variant || ""}`;
  }

  function createWheelDefaultSelection(options = {}) {
    return { kind: "note", variant: createWheelNoteVariants(options)[0]?.color || "#FFF7AB" };
  }

  function startCreateWheelSession(input = {}, options = {}) {
    const center = {
      x: finiteNumber(input.clientX),
      y: finiteNumber(input.clientY),
    };
    return {
      center,
      worldCenter: pointFromInput(input.worldCenter),
      mode: String(input.mode || "drag"),
      connector: input.connector || null,
      selection: input.selection || createWheelDefaultSelection(options),
    };
  }

  function normalizeCreateWheelAngle(angle) {
    let normalized = finiteNumber(angle);
    while (normalized < -180) normalized += 360;
    while (normalized >= 180) normalized -= 360;
    return normalized;
  }

  function angleWithinCreateWheelSegment(angle, startAngle, endAngle) {
    const normalized = normalizeCreateWheelAngle(angle);
    const start = normalizeCreateWheelAngle(startAngle);
    const end = normalizeCreateWheelAngle(endAngle);
    if (start <= end) return normalized >= start && normalized < end;
    return normalized >= start || normalized < end;
  }

  function nearestCreateWheelOption(session, clientX, clientY, options) {
    if (!session || !options.length) return null;
    return options
      .map((option) => ({
        ...option,
        distance: Math.hypot(clientX - (session.center.x + option.x), clientY - (session.center.y + option.y)),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
  }

  function createWheelPrimaryOptionAt(session, input = {}, options = {}) {
    if (!session) return null;
    const clientX = finiteNumber(input.clientX);
    const clientY = finiteNumber(input.clientY);
    const primaryOptions = createWheelPrimaryOptions(options);
    const dx = clientX - session.center.x;
    const dy = clientY - session.center.y;
    const distance = Math.hypot(dx, dy);
    const noteMagnetRadius = finiteNumber(options.noteMagnetRadius, 88);
    const noteOption = primaryOptions.find((option) => option.kind === "note") || primaryOptions[0];
    if (distance <= noteMagnetRadius) return { ...noteOption, distance };
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const matching = primaryOptions.find((option) => angleWithinCreateWheelSegment(angle, option.startAngle, option.endAngle));
    if (matching) return { ...matching, distance };
    return nearestCreateWheelOption(session, clientX, clientY, primaryOptions);
  }

  function updateCreateWheelSelection(session, input = {}, options = {}) {
    if (!session) return null;
    const clientX = finiteNumber(input.clientX);
    const clientY = finiteNumber(input.clientY);
    const previousKind = session.selection?.kind;
    const previousKey = createWheelSelectionKey(session.selection);
    const primary = createWheelPrimaryOptionAt(session, { clientX, clientY }, options);
    const kind = primary?.kind || session.selection?.kind || "note";
    let variant = kind === "note" ? createWheelNoteVariants(options)[0]?.color : kind === "shape" ? "rect" : undefined;
    const secondaryOptions = createWheelSecondaryOptions(kind, options);
    const secondary = nearestCreateWheelOption(session, clientX, clientY, secondaryOptions);
    if (secondary && secondary.distance < finiteNumber(options.secondaryHitRadius, 48)) variant = secondary.variant;
    const selection = { kind, variant };
    const nextSession = { ...session, selection };
    return {
      session: nextSession,
      selection,
      previousKind,
      kindChanged: Boolean(previousKind && previousKind !== kind),
      selectionChanged: createWheelSelectionKey(selection) !== previousKey,
    };
  }

  function assignmentWheelTargetsFromInput(targets) {
    return Array.isArray(targets) ? [...targets] : [];
  }

  function startAssignmentWheelSession(input = {}) {
    return {
      sourceId: String(input.sourceId || ""),
      center: pointFromInput(input.center),
      targets: assignmentWheelTargetsFromInput(input.targets),
      activeIndex: -1,
      activeTarget: null,
    };
  }

  function refreshAssignmentWheelSession(session, input = {}) {
    if (!session) return null;
    return {
      ...session,
      center: pointFromInput(input.center || session.center),
      targets: assignmentWheelTargetsFromInput(input.targets ?? session.targets),
      activeIndex: -1,
      activeTarget: null,
    };
  }

  function updateAssignmentWheelSession(session, input = {}) {
    if (!session) return null;
    const targets = assignmentWheelTargetsFromInput(session.targets);
    if (!targets.length) {
      return {
        ...session,
        targets,
        activeIndex: -1,
        activeTarget: null,
      };
    }
    const localX = finiteNumber(input.localX);
    const localY = finiteNumber(input.localY);
    const dx = localX - finiteNumber(session.center?.x);
    const dy = localY - finiteNumber(session.center?.y);
    const span = (Math.PI * 2) / targets.length;
    const normalized = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
    const activeIndex = Math.min(targets.length - 1, Math.max(0, Math.floor(normalized / span)));
    return {
      ...session,
      targets,
      activeIndex,
      activeTarget: targets[activeIndex] || null,
    };
  }

  function createInteractionController() {
    return {
      activeToolName,
      boardToolShortcutFromEvent,
      createModifierKeyState,
      viewportWheelDelta,
      viewportWheelIntent,
      viewportWheelPanDelta,
      viewportWheelZoomFactor,
      pointerToolOwnerForEvent,
      pointerToolActive,
      nodePointerDownIntent,
      shiftMultiSelectCaptureIntent,
      startNodeDragSession,
      updateNodeDragDeltaSession,
      nodeDragStartBounds,
      resolveObjectSnapDelta,
      finishNodeDragSession,
      startShapeResizeSession,
      updateShapeResizeSession,
      finishShapeResizeSession,
      startObjectRotateSession,
      updateObjectRotateSession,
      finishObjectRotateSession,
      startMediaCropResizeSession,
      updateMediaCropResizeSession,
      finishMediaCropResizeSession,
      startMediaCropPanSession,
      updateMediaCropPanSession,
      finishMediaCropPanSession,
      startTableTrackResizeSession,
      updateTableTrackResizeSession,
      finishTableTrackResizeSession,
      startMarqueeSelectionSession,
      updateMarqueeSelectionSession,
      marqueeSelectionPreviewSpec,
      finishMarqueeSelectionSession,
      startViewportPanSession,
      updateViewportPanSession,
      finishViewportPanSession,
      startBrushSizeDragSession,
      updateBrushSizeDragSession,
      startInkStrokeSession,
      updateInkStrokeSession,
      inkStrokePreviewSpec,
      finishInkStrokeSession,
      startDrawSession,
      updateDrawSession,
      shapeDrawPreviewSpec,
      shapeDrawCommitSpec,
      objectDrawPreviewSpec,
      objectDrawCommitSpec,
      startConnectorDragSession,
      updateConnectorDragSession,
      finishConnectorDragSession,
      startCreateWheelSession,
      updateCreateWheelSelection,
      createWheelPrimaryOptions,
      createWheelSecondaryOptions,
      createWheelSelectionKey,
      startAssignmentWheelSession,
      refreshAssignmentWheelSession,
      updateAssignmentWheelSession,
    };
  }

  return {
    activeToolName,
    boardToolShortcutFromEvent,
    createModifierKeyState,
    createInteractionController,
    viewportWheelDelta,
    viewportWheelIntent,
    viewportWheelPanDelta,
    viewportWheelZoomFactor,
    pointerToolOwnerForEvent,
    pointerToolActive,
    nodePointerDownIntent,
    shiftMultiSelectCaptureIntent,
    startNodeDragSession,
    updateNodeDragDeltaSession,
    nodeDragStartBounds,
    resolveObjectSnapDelta,
    finishNodeDragSession,
    startShapeResizeSession,
    updateShapeResizeSession,
    finishShapeResizeSession,
    startObjectRotateSession,
    updateObjectRotateSession,
    finishObjectRotateSession,
    startMediaCropResizeSession,
    updateMediaCropResizeSession,
    finishMediaCropResizeSession,
    startMediaCropPanSession,
    updateMediaCropPanSession,
    finishMediaCropPanSession,
    startTableTrackResizeSession,
    updateTableTrackResizeSession,
    finishTableTrackResizeSession,
    startMarqueeSelectionSession,
    updateMarqueeSelectionSession,
    marqueeSelectionPreviewSpec,
    finishMarqueeSelectionSession,
    startViewportPanSession,
    updateViewportPanSession,
    finishViewportPanSession,
    startBrushSizeDragSession,
    updateBrushSizeDragSession,
    startInkStrokeSession,
    updateInkStrokeSession,
    inkStrokePreviewSpec,
    finishInkStrokeSession,
    startDrawSession,
    updateDrawSession,
    shapeDrawPreviewSpec,
    shapeDrawCommitSpec,
    objectDrawPreviewSpec,
    objectDrawCommitSpec,
    startConnectorDragSession,
    updateConnectorDragSession,
    finishConnectorDragSession,
    startCreateWheelSession,
    updateCreateWheelSelection,
    createWheelPrimaryOptions,
    createWheelSecondaryOptions,
    createWheelSelectionKey,
    startAssignmentWheelSession,
    refreshAssignmentWheelSession,
    updateAssignmentWheelSession,
  };
});
