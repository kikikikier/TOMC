(function initDeckDealStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCDeckDealState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createDeckDealStateModule() {
  function normalizeId(value) {
    return String(value || "").trim();
  }

  function targetClientId(value) {
    if (value && typeof value === "object") return normalizeId(value.clientId);
    return normalizeId(value);
  }

  function createDeckDealState() {
    const targetsByDeck = new Map();
    let drag = null;

    function dragSnapshot(session = drag) {
      if (!session) return null;
      return {
        active: true,
        deck: session.deck,
        pointerId: session.pointerId,
        startClientX: session.startClientX,
        startClientY: session.startClientY,
        currentClientX: session.currentClientX,
        currentClientY: session.currentClientY,
        privateDeal: Boolean(session.privateDeal),
        target: session.target || null,
        preview: session.preview || null,
      };
    }

    function rememberTarget(deckId, target) {
      const safeDeckId = normalizeId(deckId);
      const clientId = targetClientId(target);
      if (!safeDeckId || !clientId) return { deckId: safeDeckId, clientId: "" };
      targetsByDeck.set(safeDeckId, clientId);
      return { deckId: safeDeckId, clientId };
    }

    function targetForDeck(deckId, targets = []) {
      const safeDeckId = normalizeId(deckId);
      const candidates = Array.isArray(targets) ? targets : [];
      const selected = targetsByDeck.get(safeDeckId);
      return candidates.find((person) => targetClientId(person) === selected) || candidates[0] || null;
    }

    function clearTarget(deckId) {
      const safeDeckId = normalizeId(deckId);
      const cleared = safeDeckId ? targetsByDeck.delete(safeDeckId) : false;
      return { deckId: safeDeckId, cleared };
    }

    function clear() {
      const cleared = targetsByDeck.size;
      targetsByDeck.clear();
      return { size: targetsByDeck.size, cleared };
    }

    function startDrag(facts = {}) {
      drag = {
        deck: facts.deck || null,
        pointerId: facts.pointerId,
        startClientX: Number(facts.clientX || 0),
        startClientY: Number(facts.clientY || 0),
        currentClientX: Number(facts.clientX || 0),
        currentClientY: Number(facts.clientY || 0),
        privateDeal: Boolean(facts.privateDeal),
        target: facts.target || null,
        preview: facts.preview || null,
      };
      return dragSnapshot();
    }

    function activeDrag() {
      return dragSnapshot();
    }

    function moveDrag(facts = {}) {
      if (!drag) return null;
      drag.currentClientX = Number(facts.clientX || 0);
      drag.currentClientY = Number(facts.clientY || 0);
      drag.privateDeal = Boolean(drag.privateDeal || facts.privateDeal);
      drag.target = facts.target || null;
      return dragSnapshot();
    }

    function finishDrag(facts = {}) {
      if (!drag) return null;
      const session = drag;
      drag = null;
      const endClientX = facts.clientX == null ? session.currentClientX : Number(facts.clientX || 0);
      const endClientY = facts.clientY == null ? session.currentClientY : Number(facts.clientY || 0);
      const privateDeal = Boolean(session.privateDeal || facts.privateDeal);
      return {
        active: false,
        deck: session.deck,
        pointerId: session.pointerId,
        startClientX: session.startClientX,
        startClientY: session.startClientY,
        currentClientX: session.currentClientX,
        currentClientY: session.currentClientY,
        endClientX,
        endClientY,
        distance: Math.hypot(endClientX - session.startClientX, endClientY - session.startClientY),
        privateDeal,
        target: session.target || null,
        preview: session.preview || null,
      };
    }

    function snapshot() {
      return {
        targetsByDeck: Object.fromEntries(targetsByDeck.entries()),
        size: targetsByDeck.size,
      };
    }

    return {
      activeDrag,
      clear,
      clearTarget,
      finishDrag,
      moveDrag,
      rememberTarget,
      snapshot,
      startDrag,
      targetForDeck,
    };
  }

  return { createDeckDealState };
});
