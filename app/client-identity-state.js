(function initClientIdentityStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCClientIdentityState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createClientIdentityStateModule() {
  const CLIENT_ID_STORAGE_KEY = "board-markdown-client-id";
  const CLIENT_NAME_STORAGE_KEY = "board-markdown-client-name";
  const CLIENT_AVATAR_STORAGE_KEY = "board-markdown-client-avatar";
  const AVATAR_BASE_PATH = "./assets/avatars/noto-emoji-animals";

  const DEFAULT_AVATAR_OPTIONS = Object.freeze([
    { icon: "cat-face", label: "Cat", file: "cat-face.svg" },
    { icon: "dog-face", label: "Dog", file: "dog-face.svg" },
    { icon: "fox-face", label: "Fox", file: "fox-face.svg" },
    { icon: "panda-face", label: "Panda", file: "panda-face.svg" },
    { icon: "koala", label: "Koala", file: "koala.svg" },
    { icon: "tiger-face", label: "Tiger", file: "tiger-face.svg" },
    { icon: "lion-face", label: "Lion", file: "lion-face.svg" },
    { icon: "cow-face", label: "Cow", file: "cow-face.svg" },
    { icon: "pig-face", label: "Pig", file: "pig-face.svg" },
    { icon: "frog-face", label: "Frog", file: "frog-face.svg" },
    { icon: "monkey-face", label: "Monkey", file: "monkey-face.svg" },
    { icon: "mouse-face", label: "Mouse", file: "mouse-face.svg" },
    { icon: "rabbit-face", label: "Rabbit", file: "rabbit-face.svg" },
    { icon: "bear-face", label: "Bear", file: "bear-face.svg" },
    { icon: "hamster-face", label: "Hamster", file: "hamster-face.svg" },
    { icon: "wolf-face", label: "Wolf", file: "wolf-face.svg" },
    { icon: "horse-face", label: "Horse", file: "horse-face.svg" },
    { icon: "unicorn-face", label: "Unicorn", file: "unicorn-face.svg" },
    { icon: "penguin", label: "Penguin", file: "penguin.svg" },
    { icon: "owl", label: "Owl", file: "owl.svg" },
  ]);

  const DEFAULT_AVATAR_ALIASES = Object.freeze([
    ["\u{1F431}", "cat-face"],
    ["\u{1F436}", "dog-face"],
    ["\u{1F98A}", "fox-face"],
    ["\u{1F43C}", "panda-face"],
    ["\u{1F428}", "koala"],
    ["\u{1F42F}", "tiger-face"],
    ["\u{1F981}", "lion-face"],
    ["\u{1F42E}", "cow-face"],
    ["\u{1F437}", "pig-face"],
    ["\u{1F438}", "frog-face"],
    ["\u{1F435}", "monkey-face"],
    ["\u{1F42D}", "mouse-face"],
    ["\u{1F430}", "rabbit-face"],
    ["\u{1F43B}", "bear-face"],
    ["\u{1F439}", "hamster-face"],
    ["\u{1F43A}", "wolf-face"],
    ["\u{1F434}", "horse-face"],
    ["\u{1F984}", "unicorn-face"],
    ["\u{1F427}", "penguin"],
    ["\u{1F989}", "owl"],
  ]);

  const DEFAULT_CLIENT_COLORS = Object.freeze(["#2F3542", "#5B5EAD", "#C8578E", "#9A6A38", "#4A5C7A", "#7A5275"]);

  function safeString(value) {
    return String(value ?? "").trim();
  }

  function readStorage(storage, key) {
    try {
      return storage?.getItem?.(key) || "";
    } catch {
      return "";
    }
  }

  function writeStorage(storage, key, value) {
    try {
      storage?.setItem?.(key, String(value));
    } catch {
      // Identity fallback must not block board startup when storage is unavailable.
    }
  }

  function randomIndex(length, random = Math.random) {
    const count = Math.max(0, Math.floor(Number(length) || 0));
    if (!count) return 0;
    const value = Number(random());
    return Math.min(count - 1, Math.max(0, Math.floor((Number.isFinite(value) ? value : 0) * count)));
  }

  function createClientId({ now = Date.now, random = Math.random } = {}) {
    const timestamp = Math.max(0, Math.floor(Number(now()) || 0)).toString(36);
    const suffix = String(Number(random()) || 0).toString(36).slice(2, 8) || "0";
    return `c-${timestamp}-${suffix}`;
  }

  function cloneAvatarOptions(options) {
    return (Array.isArray(options) && options.length ? options : DEFAULT_AVATAR_OPTIONS)
      .map((item) => ({
        icon: safeString(item.icon),
        label: safeString(item.label) || safeString(item.icon),
        file: safeString(item.file),
      }))
      .filter((item) => item.icon && item.file);
  }

  function createAliasMap(aliases = DEFAULT_AVATAR_ALIASES) {
    return new Map((Array.isArray(aliases) ? aliases : DEFAULT_AVATAR_ALIASES)
      .map(([from, to]) => [safeString(from), safeString(to)])
      .filter(([from, to]) => from && to));
  }

  function clientColorFor(id, colors = DEFAULT_CLIENT_COLORS) {
    const palette = Array.isArray(colors) && colors.length ? colors : DEFAULT_CLIENT_COLORS;
    let hash = 0;
    String(id || "").split("").forEach((char) => {
      hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    });
    return palette[hash % palette.length];
  }

  function createClientIdentityState(options = {}) {
    const storage = options.storage;
    const build = safeString(options.build);
    const random = typeof options.random === "function" ? options.random : Math.random;
    const now = typeof options.now === "function" ? options.now : Date.now;
    const avatarOptions = cloneAvatarOptions(options.avatarOptions);
    const aliases = createAliasMap(options.avatarAliases);

    function normalizeAvatarIcon(icon) {
      const raw = safeString(icon);
      const alias = aliases.get(raw);
      if (alias) return normalizeAvatarIcon(alias);
      const byId = avatarOptions.find((item) => item.icon === raw);
      if (byId) return byId.icon;
      const rawLower = raw.toLowerCase();
      const byLabel = avatarOptions.find((item) => item.label.toLowerCase() === rawLower);
      return byLabel?.icon || avatarOptions[0]?.icon || "avatar";
    }

    function avatarOption(icon) {
      const normalized = normalizeAvatarIcon(icon);
      return avatarOptions.find((item) => item.icon === normalized) || avatarOptions[0];
    }

    function getClientId() {
      let id = safeString(readStorage(storage, CLIENT_ID_STORAGE_KEY));
      if (!id) {
        id = createClientId({ now, random });
        writeStorage(storage, CLIENT_ID_STORAGE_KEY, id);
      }
      return id;
    }

    function getClientName() {
      return safeString(readStorage(storage, CLIENT_NAME_STORAGE_KEY));
    }

    function getClientAvatar() {
      let avatar = safeString(readStorage(storage, CLIENT_AVATAR_STORAGE_KEY));
      if (!avatar) avatar = avatarOptions[randomIndex(avatarOptions.length, random)]?.icon || "";
      avatar = normalizeAvatarIcon(avatar);
      writeStorage(storage, CLIENT_AVATAR_STORAGE_KEY, avatar);
      return avatar;
    }

    function avatarUrl(icon) {
      const option = avatarOption(icon);
      const version = build ? `?v=${encodeURIComponent(build)}` : "";
      return `${AVATAR_BASE_PATH}/${option.file}${version}`;
    }

    function avatarMark(icon) {
      return avatarOption(icon).label.slice(0, 1).toUpperCase();
    }

    function avatarHtml(icon, htmlOptions = {}) {
      const escapeHtml = htmlOptions.escapeHtml || ((value) => String(value ?? ""));
      const escapeAttr = htmlOptions.escapeAttr || escapeHtml;
      const className = safeString(htmlOptions.className) || "avatar-icon";
      const option = avatarOption(icon);
      const fallback = avatarMark(option.icon);
      return `<span class="${escapeAttr(className)}" title="${escapeAttr(option.label)}"><img class="avatar-image" src="${escapeAttr(avatarUrl(option.icon))}" alt="${escapeAttr(option.label)}" draggable="false" data-avatar-fallback="${escapeAttr(fallback)}" /><span class="avatar-image-fallback" aria-hidden="true">${escapeHtml(fallback)}</span></span>`;
    }

    function client() {
      const id = getClientId();
      return {
        id,
        name: getClientName(),
        avatar: getClientAvatar(),
        color: clientColorFor(id, options.colors),
      };
    }

    function handleAvatarImageError(event) {
      const image = event?.target;
      if (!image?.dataset?.avatarFallback) return;
      image.closest?.(".avatar-icon")?.classList?.add?.("avatar-icon-broken");
    }

    return {
      avatarOptions: () => avatarOptions.map((item) => ({ ...item })),
      normalizeAvatarIcon,
      avatarOption: (icon) => ({ ...avatarOption(icon) }),
      avatarUrl,
      avatarHtml,
      avatarMark,
      clientColorFor: (id) => clientColorFor(id, options.colors),
      client,
      handleAvatarImageError,
    };
  }

  return {
    DEFAULT_AVATAR_OPTIONS,
    DEFAULT_AVATAR_ALIASES,
    createClientIdentityState,
    clientColorFor,
  };
});
