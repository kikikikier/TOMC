(function initPlayingCardCatalogModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCPlayingCardCatalog = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createPlayingCardCatalogModule() {
  const DEFAULT_ASSET_HREF = "./assets/cards/minimalist_playing_cards_52.svg";
  const CARD_SHEET = { width: 2209.66, height: 855.4 };
  const CARD_BOX = { x: 0.7, y: 0.7, width: 140, height: 200, xStep: 158, yStep: 218 };
  const CARD_BACK_BOX = { x: 2068.41, y: 337.85, width: 140.36, height: 197.69 };
  const CARD_RANKS = [
    { code: "a", label: "A", name: "Ace" },
    { code: "2", label: "2", name: "2" },
    { code: "3", label: "3", name: "3" },
    { code: "4", label: "4", name: "4" },
    { code: "5", label: "5", name: "5" },
    { code: "6", label: "6", name: "6" },
    { code: "7", label: "7", name: "7" },
    { code: "8", label: "8", name: "8" },
    { code: "9", label: "9", name: "9" },
    { code: "10", label: "10", name: "10" },
    { code: "j", label: "J", name: "Jack" },
    { code: "q", label: "Q", name: "Queen" },
    { code: "k", label: "K", name: "King" },
  ];
  const CARD_SUITS = [
    { code: "s", id: "spades", symbol: "S", name: "Spades" },
    { code: "h", id: "hearts", symbol: "H", name: "Hearts" },
    { code: "d", id: "diamonds", symbol: "D", name: "Diamonds" },
    { code: "c", id: "clubs", symbol: "C", name: "Clubs" },
  ];

  function cloneBox(box) {
    return {
      x: Number(box.x || 0),
      y: Number(box.y || 0),
      width: Number(box.width || 0),
      height: Number(box.height || 0),
    };
  }

  function cloneCard(card) {
    if (!card) return null;
    return {
      code: card.code,
      rank: { ...card.rank },
      suit: { ...card.suit },
      x: card.x,
      y: card.y,
      width: card.width,
      height: card.height,
      label: card.label,
    };
  }

  function normalizeCode(value) {
    return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function createDeck() {
    return CARD_SUITS.flatMap((suit, suitIndex) =>
      CARD_RANKS.map((rank, rankIndex) => ({
        code: `${rank.code}${suit.code}`,
        rank,
        suit,
        x: CARD_BOX.x + rankIndex * CARD_BOX.xStep,
        y: CARD_BOX.y + suitIndex * CARD_BOX.yStep,
        width: CARD_BOX.width,
        height: CARD_BOX.height,
        label: `${rank.name} of ${suit.name}`,
      })),
    );
  }

  function createPlayingCardCatalog(options = {}) {
    const assetHref = String(options.assetHref || DEFAULT_ASSET_HREF);
    const deck = createDeck();
    const cardsByCode = new Map(deck.map((card) => [card.code, card]));

    function cardByCode(value) {
      return cloneCard(cardsByCode.get(normalizeCode(value)));
    }

    function cards() {
      return deck.map(cloneCard);
    }

    function drawnCodesForDeck(deckId, nodes = []) {
      const safeDeckId = String(deckId || "");
      if (!safeDeckId || !Array.isArray(nodes)) return new Set();
      return new Set(
        nodes
          .filter((node) => node?.type === "card" && String(node.deck || "") === safeDeckId)
          .map((node) => normalizeCode(node.card))
          .filter(Boolean),
      );
    }

    function remainingCardsForDeck(deckId, nodes = []) {
      const drawn = drawnCodesForDeck(deckId, nodes);
      return deck.filter((card) => !drawn.has(card.code)).map(cloneCard);
    }

    function renderPlan(value, renderOptions = {}) {
      const card = value && typeof value === "object" ? value : cardByCode(value);
      const back = Boolean(renderOptions.back || !card);
      const box = back ? cloneBox(CARD_BACK_BOX) : cloneBox(card);
      const label = back ? "Card back" : card.label;
      const clipSeed = String(back ? "back" : card.code).replace(/[^a-z0-9_-]/gi, "");
      return {
        assetHref,
        box,
        clipId: `cardClip-${clipSeed}`,
        label,
        sheet: { ...CARD_SHEET },
      };
    }

    return {
      cardByCode,
      cards,
      drawnCodesForDeck,
      normalizeCode,
      remainingCardsForDeck,
      renderPlan,
    };
  }

  return { createPlayingCardCatalog };
});
