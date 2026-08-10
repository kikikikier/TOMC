(function initRenderAdapterRegistryModule(root, factory) {
  const moduleValue = factory(root);
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCRenderAdapterRegistry = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createRenderAdapterRegistryModule(root) {
  const PluginManifestLoaderModule = root.TOMCPluginManifestLoader || null;
  const PluginObjectRuntimeModule = root.TOMCPluginObjectRuntime || null;
  const PluginMissingRendererModule = root.TOMCPluginMissingRenderer || { renderMissingPlugin: fallbackRenderMissingPlugin };
  const PluginEntityRegistryModule = root.TOMCPluginEntityRegistry || {
    normalizePluginCode,
    pluginEntityByCode(code) {
      const normalized = normalizePluginCode(code);
      return normalized ? { code: normalized, name: `Plugin ${normalized}`, objects: [] } : null;
    },
    officialPluginEntities() {
      return [];
    },
  };
  const PluginInstallStateModule = root.TOMCPluginInstallState || {
    createPluginInstallState() {
      return {
        viewForPlugin(entity = {}) {
          const code = normalizePluginCode(entity.code);
          return { code, installed: false, enabled: false, disabled: false, removed: false };
        },
      };
    },
  };
  const SELFHOST_PLUGIN_OBJECT_TYPES = new Set(["poker-table", "chip-stack", "poker-board"]);

  function normalizePluginCode(value) {
    return String(value || "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 5);
  }

  function fallbackRenderMissingPlugin(element, pluginObject = {}) {
    if (!element) return { handled: false, adapterId: "plugin-missing" };
    const label = pluginObject.typeKey || pluginObject.localType || "plugin object";
    element.innerHTML = `
      <section class="plugin-missing-render checker-missing-plugin" aria-label="Missing plugin object">
        <div class="plugin-missing-checker" aria-hidden="true"></div>
        <div class="plugin-missing-card">
          <strong>Missing plugin</strong>
          <span>${escapeHtml(label)}</span>
        </div>
      </section>
    `;
    return { handled: true, adapterId: "plugin-missing" };
  }

  function asFiniteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function px(value, fallback = 0) {
    return `${asFiniteNumber(value, fallback)}px`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/"/g, "&quot;");
  }

  function clamp01(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 1;
    return Math.max(0, Math.min(1, number));
  }

  function normalizeHex(value, fallback = "#2F3542") {
    const raw = String(value || "").trim();
    if (/^#[0-9a-f]{6}$/i.test(raw)) return raw;
    if (/^#[0-9a-f]{3}$/i.test(raw)) {
      return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
    }
    return fallback;
  }

  function colorWithOpacity(hex, opacity) {
    const clean = normalizeHex(hex).slice(1);
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${clamp01(opacity)})`;
  }

  function basename(src) {
    return String(src || "").split(/[\\/]/).pop().split("?")[0].split("#")[0];
  }

  function parseInkPoints(content) {
    return String(content || "")
      .trim()
      .split(/\s+/)
      .map((part) => {
        const [x, y] = part.split(",").map(Number);
        return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
      })
      .filter(Boolean);
  }

  function roundCoord(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  function gridTemplatePx(sizes = []) {
    return sizes.map((size) => `${Math.max(1, roundCoord(size))}px`).join(" ");
  }

  function formatTrackSizes(sizes = []) {
    return sizes.map((size) => roundCoord(size)).join(",");
  }

  function pointsToSvgPath(points) {
    if (!points.length) return "";
    return points.map((point, index) => `${index ? "L" : "M"} ${roundCoord(point.x)} ${roundCoord(point.y)}`).join(" ");
  }

  function pdfReaderMode(node) {
    return node?.mode === "page" ? "page" : "scroll";
  }

  function pdfReaderPage(node) {
    return Math.max(1, Math.round(Number(node?.page || 1)) || 1);
  }

  function pdfReaderUrl(src, mode = "scroll", page = 1) {
    const cleanSrc = String(src || "").split("#")[0];
    const params = mode === "page"
      ? `page=${Math.max(1, Math.round(Number(page) || 1))}&toolbar=0&navpanes=0&scrollbar=0&view=FitH`
      : "toolbar=0&navpanes=0&view=FitH";
    return `${cleanSrc}#${params}`;
  }

  function defaultResolveMediaSrc(src) {
    return { src: src || "", type: "" };
  }

  function defaultCrop() {
    return { x: 0, y: 0, w: 1, h: 1 };
  }

  function defaultIsCroppedMediaCrop() {
    return false;
  }

  function defaultCropToMediaStyle() {
    return "left:0%;top:0%;width:100%;height:100%;";
  }

  function nodeShellDescriptor(node = {}, options = {}) {
    const type = String(node.type || "node");
    const id = String(node.id || "");
    const lock = options.lock || null;
    const classNames = ["node", "draggable", `${type}-node`];
    const dataset = {
      id: `#${id}`,
      nodeId: id,
    };
    const style = {
      left: px(node.x),
      top: px(node.y),
      width: px(node.width),
      height: px(node.height),
      transform: `rotate(${asFiniteNumber(node.rotate)}deg)`,
    };
    const styleProperties = {};
    if (lock) {
      classNames.push("locked-by-other");
      styleProperties["--lock-color"] = lock.color || "#2F3542";
      dataset.lockedBy = lock.name || "Someone";
    }
    return {
      tagName: "article",
      classNames,
      dataset,
      style,
      styleProperties,
    };
  }

  function applyNodeShellDescriptor(element, descriptor) {
    if (!element || !descriptor) return element;
    element.className = descriptor.classNames.join(" ");
    Object.entries(descriptor.dataset || {}).forEach(([key, value]) => {
      element.dataset[key] = value;
    });
    Object.entries(descriptor.style || {}).forEach(([key, value]) => {
      element.style[key] = value;
    });
    Object.entries(descriptor.styleProperties || {}).forEach(([key, value]) => {
      element.style.setProperty(key, value);
    });
    return element;
  }

  function toggleClass(element, className, active) {
    if (element?.classList?.toggle) {
      element.classList.toggle(className, Boolean(active));
      return;
    }
    const classes = new Set(String(element?.className || "").split(/\s+/).filter(Boolean));
    if (active) classes.add(className);
    else classes.delete(className);
    if (element) element.className = [...classes].join(" ");
  }

  function createNodeElement(node = {}, options = {}) {
    const doc = options.document || root.document;
    if (!doc?.createElement) throw new Error("RenderAdapterRegistry requires a document adapter");
    const descriptor = nodeShellDescriptor(node, options);
    const element = doc.createElement(descriptor.tagName);
    return applyNodeShellDescriptor(element, descriptor);
  }

  function isPluginNode(node = {}) {
    return Boolean(
      node.pluginCode
        || /^&[0-9A-Z]{5}&$/i.test(String(node.blockType || ""))
        || SELFHOST_PLUGIN_OBJECT_TYPES.has(String(node.type || "")),
    );
  }

  function pluginCodeFromNode(node = {}) {
    const directCode = PluginEntityRegistryModule?.normalizePluginCode
      ? PluginEntityRegistryModule.normalizePluginCode(node.pluginCode || node.plugin || node.code)
      : String(node.pluginCode || node.plugin || node.code || "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 5);
    if (directCode) return directCode;
    const blockMatch = String(node.blockType || "").trim().match(/^&([0-9A-Z]{5})&$/i);
    return blockMatch ? blockMatch[1].toUpperCase() : "";
  }

  function entityOwnsObjectType(entity = {}, objectType = "") {
    const type = String(objectType || "");
    const objectTypes = Array.isArray(entity.objectTypes)
      ? entity.objectTypes
      : Array.isArray(entity.objects)
        ? entity.objects.map((object) => String(object?.type || "")).filter(Boolean)
        : [];
    return objectTypes.includes(type);
  }

  function pluginEntityForRenderNode(node = {}) {
    const code = pluginCodeFromNode(node);
    if (code && PluginEntityRegistryModule?.pluginEntityByCode) {
      return PluginEntityRegistryModule.pluginEntityByCode(code);
    }
    if (!PluginEntityRegistryModule?.officialPluginEntities) return {};
    return PluginEntityRegistryModule.officialPluginEntities()
      .find((entity) => entityOwnsObjectType(entity, node.type)) || {};
  }

  function officialPluginCodes() {
    if (!PluginEntityRegistryModule?.officialPluginEntities) return [];
    return PluginEntityRegistryModule.officialPluginEntities()
      .map((entity) => PluginEntityRegistryModule.normalizePluginCode?.(entity.code) || String(entity.code || ""))
      .filter(Boolean);
  }

  function installViewForPluginRenderNode(node = {}, context = {}) {
    const pluginObjectType = SELFHOST_PLUGIN_OBJECT_TYPES.has(String(node.type || ""));
    const entity = pluginEntityForRenderNode(node);
    const code = entity?.code || pluginCodeFromNode(node) || (pluginObjectType ? "00000" : "");
    if (!code) return null;
    const hasExplicitPluginCode = Boolean(pluginCodeFromNode(node));
    if (!hasExplicitPluginCode && !pluginObjectType && !entityOwnsObjectType(entity, node.type)) return null;
    const installState = context.pluginInstallState || (PluginInstallStateModule?.createPluginInstallState
      ? PluginInstallStateModule.createPluginInstallState({ officialCodes: officialPluginCodes() })
      : null);
    const view = installState?.viewForPlugin
      ? installState.viewForPlugin(entity?.code ? entity : { code })
      : { code, installed: true, enabled: true, disabled: false, removed: false };
    return { code, entity, view };
  }

  function renderMissingPluginNode(element, node = {}, availability = {}) {
    if (!PluginMissingRendererModule?.renderMissingPlugin) return { handled: false, adapterId: "plugin-missing" };
    const code = availability.code || pluginCodeFromNode(node);
    const localType = String(node.localType || node.type || "object");
    return PluginMissingRendererModule.renderMissingPlugin(element, {
      id: node.id || "",
      code,
      localType,
      typeKey: `&${code || "00000"}&:${localType}`,
      manifest: availability.entity || null,
      definition: null,
      missing: true,
      missingReason: availability.view?.removed ? "removed" : "disabled",
    });
  }

  function maybeRenderMissingPluginNode(element, node = {}, context = {}) {
    const availability = installViewForPluginRenderNode(node, context);
    if (!availability) return null;
    if (!availability.view?.installed || availability.view?.removed || !availability.view?.enabled) {
      return renderMissingPluginNode(element, node, availability);
    }
    return null;
  }

  function createDefaultPluginRuntime() {
    if (!PluginManifestLoaderModule?.createPluginManifestLoader || !PluginObjectRuntimeModule?.createPluginObjectRuntime) return null;
    const manifestLoader = PluginManifestLoaderModule.createPluginManifestLoader();
    return PluginObjectRuntimeModule.createPluginObjectRuntime({ manifestLoader });
  }

  function pluginHostHtml(pluginObject = {}) {
    const label = pluginObject.definition?.label || pluginObject.localType || "Plugin object";
    const slots = Object.entries(pluginObject.slots || {});
    const outputs = pluginObject.outputs || [];
    return `
      <section class="plugin-object-render" data-plugin-type-key="${escapeAttr(pluginObject.typeKey)}">
        <header>
          <strong>${escapeHtml(label)}</strong>
          <span>${escapeHtml(pluginObject.typeKey)}</span>
        </header>
        <div class="plugin-object-slots">
          ${slots.length ? slots.map(([name, items]) => `
            <div class="plugin-object-slot" data-plugin-slot="${escapeAttr(name)}">
              <b>${escapeHtml(name)}</b>
              <span>${Array.isArray(items) ? items.length : 0} items</span>
            </div>
          `).join("") : '<div class="plugin-object-slot empty">No slot items yet</div>'}
        </div>
        <footer>
          ${outputs.length ? outputs.map((output) => `<span>${escapeHtml(output.name)}: ${escapeHtml(output.value ?? output.fallback ?? "")}</span>`).join("") : "<span>No outputs</span>"}
        </footer>
      </section>
    `;
  }

  function pluginRendererFor(context = {}, pluginObject = {}) {
    const registry = context.pluginRenderers || null;
    if (registry?.get) return registry.get(pluginObject.code) || registry.get(pluginObject.typeKey) || null;
    if (registry && typeof registry === "object") return registry[pluginObject.code] || registry[pluginObject.typeKey] || null;
    return null;
  }

  function pluginAdapter(element, node, context = {}) {
    if (context.pluginRuntimeRenderer && typeof context.pluginRuntimeRenderer.render === "function") {
      return context.pluginRuntimeRenderer.render(element, node, {
        ...context,
        fallbackHtml: pluginHostHtml,
      });
    }
    const runtime = context.pluginObjectRuntime || createDefaultPluginRuntime();
    if (!runtime?.pluginObjectFromNode) return { handled: false, adapterId: "plugin" };
    const pluginObject = runtime.pluginObjectFromNode(node);
    if (pluginObject.missing) {
      return PluginMissingRendererModule?.renderMissingPlugin
        ? PluginMissingRendererModule.renderMissingPlugin(element, pluginObject)
        : { handled: false, adapterId: "plugin-missing" };
    }
    const missingByInstallState = maybeRenderMissingPluginNode(element, node, context);
    if (missingByInstallState) return missingByInstallState;
    if (element.dataset) {
      element.dataset.pluginCode = pluginObject.code;
      element.dataset.pluginLocalType = pluginObject.localType;
      element.dataset.pluginTypeKey = pluginObject.typeKey;
    }
    const renderer = pluginRendererFor(context, pluginObject);
    if (renderer && typeof renderer.render === "function") {
      element.innerHTML = renderer.render(pluginObject, {
        operationBridge: context.pluginOperationBridge || null,
        runtime,
      });
    } else {
      element.innerHTML = pluginHostHtml(pluginObject);
    }
    return { handled: true, adapterId: "plugin", bind: "pluginObject" };
  }

  function originAdapter(element, node) {
    element.style.width = "1px";
    element.style.height = "1px";
    element.innerHTML = `<span>#${escapeHtml(node.id || "")}</span>`;
    return { handled: true, adapterId: "origin" };
  }

  function mathAdapter(element, node, context = {}) {
    const mathBlockHtml = typeof context.mathBlockHtml === "function"
      ? context.mathBlockHtml
      : (value) => `<pre>${escapeHtml(value)}</pre>`;
    element.innerHTML = `<div class="math-content" spellcheck="false">${mathBlockHtml(node.content || "")}</div>`;
    return { handled: true, adapterId: "math" };
  }

  function inkAdapter(element, node) {
    const points = parseInkPoints(node.content);
    const path = pointsToSvgPath(points);
    const stroke = node.stroke || node.color || "#1f2937";
    const strokeWidth = Math.max(1, Number(node.strokeWidth || 5));
    element.style.setProperty("--ink-stroke", stroke);
    element.style.setProperty("--ink-width", strokeWidth);
    element.innerHTML = `<svg class="ink-render" viewBox="0 0 ${Math.max(1, Number(node.width) || 0)} ${Math.max(1, Number(node.height) || 0)}" aria-label="${escapeAttr(node.id)}"><path d="${escapeAttr(path)}" fill="none" stroke="${escapeAttr(stroke)}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
    return { handled: true, adapterId: "ink" };
  }

  function pdfAdapter(element, node, context = {}) {
    const resolveMediaSrc = typeof context.resolveMediaSrc === "function" ? context.resolveMediaSrc : defaultResolveMediaSrc;
    const media = resolveMediaSrc(node.src || "");
    const mode = pdfReaderMode(node);
    const page = pdfReaderPage(node);
    const src = pdfReaderUrl(media.src, mode, page);
    const fileName = basename(node.src || media.src || "Document.pdf") || "Document.pdf";
    element.innerHTML = `
    <div class="pdf-reader" data-pdf-mode="${escapeAttr(mode)}" data-pdf-render-backend="pdfjs-canvas" data-pdf-src="${escapeAttr(media.src)}" data-pdf-page="${page}">
      <div class="pdf-reader-toolbar">
        <span class="pdf-reader-title" title="${escapeAttr(fileName)}">${escapeHtml(fileName)}</span>
        <span class="pdf-reader-mode" role="group" aria-label="PDF reading mode">
          <button type="button" data-pdf-action="mode-scroll" class="${mode === "scroll" ? "active" : ""}" aria-pressed="${mode === "scroll" ? "true" : "false"}">Scroll</button>
          <button type="button" data-pdf-action="mode-page" class="${mode === "page" ? "active" : ""}" aria-pressed="${mode === "page" ? "true" : "false"}">Page</button>
        </span>
        <span class="pdf-reader-pager" ${mode === "page" ? "" : "hidden"}>
          <button type="button" data-pdf-action="previous-page" aria-label="Previous page">&lsaquo;</button>
          <span>${page}</span>
          <button type="button" data-pdf-action="next-page" aria-label="Next page">&rsaquo;</button>
        </span>
      </div>
      <div class="pdf-reader-body">
        <div class="pdf-reader-canvas-host" data-pdf-canvas-host aria-label="${escapeAttr(fileName)}"></div>
        <div class="pdf-reader-loading" data-pdf-loading>Rendering PDF...</div>
        <iframe class="pdf-reader-frame" src="${escapeAttr(src)}" title="${escapeAttr(fileName)}" loading="lazy"></iframe>
        <div class="pdf-reader-wheel-layer" aria-hidden="true"></div>
      </div>
    </div>
  `;
    return { handled: true, adapterId: "pdf", bind: "pdfReaderControls" };
  }

  function mediaAdapter(element, node, context = {}) {
    const resolveMediaSrc = typeof context.resolveMediaSrc === "function" ? context.resolveMediaSrc : defaultResolveMediaSrc;
    const parseCrop = typeof context.parseCrop === "function" ? context.parseCrop : defaultCrop;
    const isCroppedMediaCrop = typeof context.isCroppedMediaCrop === "function" ? context.isCroppedMediaCrop : defaultIsCroppedMediaCrop;
    const cropToMediaStyle = typeof context.cropToMediaStyle === "function" ? context.cropToMediaStyle : defaultCropToMediaStyle;
    const mediaPlaybackView = typeof context.mediaPlaybackView === "function" ? context.mediaPlaybackView : defaultMediaPlaybackView;
    const src = node.src || "";
    const media = resolveMediaSrc(src);
    const crop = parseCrop(node.crop);
    element.classList?.toggle?.("cropped-media-node", isCroppedMediaCrop(crop));
    const cropStyle = cropToMediaStyle(crop);
    const uploadState = mediaUploadState(node);
    if (uploadState) {
      element.innerHTML = mediaUploadPlaceholderHtml(node, media, uploadState, cropStyle);
      return { handled: true, adapterId: "media" };
    }
    const playbackView = mediaPlaybackView(node, { media });
    if (playbackView.kind === "sync-video") {
      element.innerHTML = syncVideoHtml(node, media, playbackView, cropStyle);
    } else if (playbackView.kind === "loop-video" || /\.(mp4|webm)$/i.test(src) || /^video\//.test(media.type || "")) {
      element.innerHTML = `<div class="media-crop-render"><video src="${escapeAttr(media.src)}" autoplay muted loop playsinline style="${cropStyle}"></video></div>`;
    } else {
      element.innerHTML = `<div class="media-crop-render"><img src="${escapeAttr(media.src)}" alt="${escapeAttr(node.id)}" style="${cropStyle}" /></div>`;
    }
    const result = { handled: true, adapterId: "media" };
    if (playbackView.kind === "sync-video") result.bind = "mediaPlayback";
    return result;
  }

  function mediaUploadState(node = {}) {
    const state = String(node.uploadState || node.upload || "").trim().toLowerCase();
    if (!state || state === "ready" || state === "complete" || state === "done") return "";
    return state;
  }

  function mediaUploadProgress(node = {}) {
    const value = Number(node.uploadProgress ?? node.progress);
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100, Math.round(value)));
  }

  function mediaUploadPlaceholderHtml(node, media, uploadState, cropStyle = "") {
    const progress = mediaUploadProgress(node);
    const fileName = node.uploadName || basename(node.src || "") || "media";
    const message = node.uploadMessage || (uploadState === "error" ? "Upload failed" : uploadState === "reading" ? "Preparing file" : "Uploading");
    const previewSrc = String(media?.src || "");
    const previewType = String(media?.type || node.uploadType || "");
    const hasLocalPreview = previewSrc && !/^pending:/i.test(previewSrc);
    const preview = hasLocalPreview
      ? /^video\//i.test(previewType) || /\.(mp4|webm)$/i.test(previewSrc)
        ? `<video class="media-upload-preview" src="${escapeAttr(previewSrc)}" muted playsinline preload="metadata" style="${cropStyle}" aria-hidden="true"></video>`
        : `<img class="media-upload-preview" src="${escapeAttr(previewSrc)}" alt="" style="${cropStyle}" aria-hidden="true" />`
      : "";
    return `
      <section class="media-upload-placeholder ${uploadState === "error" ? "is-error" : ""}" aria-label="Media upload">
        ${preview}
        <div class="media-upload-shade"></div>
        <div class="media-upload-content">
          <strong>${escapeHtml(fileName)}</strong>
          <span>${escapeHtml(message)}</span>
          <div class="media-upload-progress" style="--media-upload-progress: ${progress}%">
            <span></span>
          </div>
          <em>${progress}%</em>
        </div>
      </section>
    `;
  }

  function defaultMediaPlaybackView(node = {}, options = {}) {
    const mediaType = options.media?.type || "";
    const src = options.media?.src || node.src || "";
    const isVideo = /\.(mp4|webm)$/i.test(src) || /^video\//.test(mediaType);
    return {
      kind: isVideo ? "loop-video" : "image",
      controls: false,
      muted: true,
      loop: isVideo,
      playback: isVideo ? "playing" : "paused",
      currentTime: 0,
      volume: 0,
      markers: [],
    };
  }

  function mediaIconSvg(name) {
    const icons = {
      play: '<svg class="media-control-icon media-icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>',
      pause: '<svg class="media-control-icon media-icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"></path></svg>',
      previous: '<svg class="media-control-icon media-icon-previous" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM18 6v12l-9-6z"></path></svg>',
      next: '<svg class="media-control-icon media-icon-next" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM6 6v12l9-6z"></path></svg>',
      comment: '<svg class="media-control-icon media-icon-comment" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v10H9.8L6 18.6V15H5z"></path></svg>',
      volume: '<svg class="media-control-icon media-icon-volume" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5-.7 1.4-1.4A7.8 7.8 0 0 1 20 12a7.8 7.8 0 0 1-2.1 5.1l-1.4-1.4A5.7 5.7 0 0 0 18 12c0-1.4-.5-2.7-1.5-3.7z"></path></svg>',
      muted: '<svg class="media-control-icon media-icon-muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm13.6 3 2.2-2.2-1.4-1.4-2.2 2.2L14 8.4l-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2 1.4-1.4L17.6 12z"></path></svg>',
    };
    return icons[name] || "";
  }

  function syncVideoHtml(node, media, playbackView, cropStyle) {
    const markers = Array.isArray(playbackView.markers) ? playbackView.markers : [];
    const duration = Math.max(0, asFiniteNumber(playbackView.duration, 0));
    const currentTime = Math.max(0, asFiniteNumber(playbackView.currentTime, 0));
    const volume = playbackView.muted ? 0 : clamp01(playbackView.volume ?? 1);
    const markerButtons = markers.map((marker) => `
          <button
            type="button"
            class="media-timecode-marker${marker.resolved ? " resolved" : ""}"
            data-media-timecode-action="jump"
            data-timecode="${escapeAttr(marker.time)}"
            data-comment-id="${escapeAttr(marker.id)}"
            title="${escapeAttr(`${marker.label} ${marker.text}`)}"
          >
            <span>${escapeHtml(marker.label)}</span>
            <strong>${escapeHtml(marker.text)}</strong>
          </button>
        `).join("");
    return `
      <section class="media-player-render">
        <media-controller class="tomc-media-controller">
          <video
            slot="media"
            src="${escapeAttr(media.src)}"
            playsinline
            preload="auto"
            data-media-sync-video="true"
            data-media-node-id="${escapeAttr(node.id)}"
            data-playback="${escapeAttr(playbackView.playback)}"
            data-playhead="${escapeAttr(playbackView.playhead)}"
            data-playback-at="${escapeAttr(playbackView.playbackAt)}"
            data-current-time="${escapeAttr(playbackView.currentTime)}"
            style="${cropStyle}"
          ></video>
          <span class="media-timecode-rail" data-media-timecode-rail>${markerButtons}</span>
          <media-control-bar class="media-custom-controls" data-media-player-control="true">
            <span class="media-control-row">
              <button type="button" class="media-control-button media-chrome-button media-play-toggle" data-media-playback-action="toggle" aria-label="Play or pause video">${mediaIconSvg("play")}${mediaIconSvg("pause")}</button>
              <span class="media-time-readout" data-media-time-readout></span>
              <span class="media-control-spacer" aria-hidden="true"></span>
              <span class="media-timecode-nav">
                <button type="button" class="media-control-button media-timecode-prev" data-media-timecode-action="prev" aria-label="Previous timecode comment">${mediaIconSvg("previous")}</button>
                <button type="button" class="media-control-button media-timecode-add" data-media-timecode-action="add" aria-label="Add timecode comment">${mediaIconSvg("comment")}</button>
                <button type="button" class="media-control-button media-timecode-next" data-media-timecode-action="next" aria-label="Next timecode comment">${mediaIconSvg("next")}</button>
              </span>
              <button type="button" class="media-control-button media-chrome-button media-mute-toggle" data-media-playback-action="mute" aria-label="Mute or unmute video">${mediaIconSvg("volume")}${mediaIconSvg("muted")}</button>
              <input type="range" class="media-volume-input" data-media-playback-action="volume" min="0" max="1" step="0.01" value="${escapeAttr(volume)}" aria-label="Video volume" />
            </span>
            <span class="media-timeline-row">
              <input type="range" class="media-progress-input" data-media-playback-action="scrub" min="0" max="${escapeAttr(duration)}" step="0.01" value="${escapeAttr(Math.min(currentTime, duration || currentTime))}" aria-label="Video timeline" />
            </span>
          </media-control-bar>
        </media-controller>
      </section>
    `;
  }

  function shapeAdapter(element, node) {
    const kind = String(node.kind || "rect") || "rect";
    const fill = node.fill || node.color || "#DCE3EA";
    const stroke = node.stroke || "#2F3542";
    const strokeWidth = Math.max(0, asFiniteNumber(node.strokeWidth ?? 2, 2));
    const fillOpacity = clamp01(node.fillOpacity ?? 1);
    const strokeOpacity = clamp01(node.strokeOpacity ?? 1);
    const radius = Math.max(0, asFiniteNumber(node.radius ?? 4, 4));
    if (element.classList?.add) element.classList.add(kind);
    else element.className = `${element.className || ""} ${kind}`.trim();
    element.style.setProperty("--shape-stroke", stroke);
    element.style.setProperty("--shape-stroke-width", `${strokeWidth}px`);
    element.style.setProperty("--shape-stroke-opacity", strokeOpacity);
    element.style.setProperty("--shape-radius", `${radius}px`);
    element.style.background = colorWithOpacity(fill, fillOpacity);
    element.style.borderWidth = `${strokeWidth}px`;
    element.style.borderColor = colorWithOpacity(stroke, strokeOpacity);
    element.innerHTML = node.label ? `<span class="shape-label">${escapeHtml(node.label)}</span>` : "";
    return { handled: true, adapterId: "shape" };
  }

  function vizAdapter(element, node, context = {}) {
    const renderVisualizationHtml = typeof context.renderVisualizationHtml === "function"
      ? context.renderVisualizationHtml
      : (nextNode) => `<div class="viz-card viz-error">${escapeHtml(nextNode.title || nextNode.id || "Visualization")}</div>`;
    element.innerHTML = renderVisualizationHtml(node, {
      selectedPartKey: context.selectedVisualizationPartKey || "",
    });
    return { handled: true, adapterId: "viz", bind: "visualizationParts" };
  }

  function defaultNotePaletteColor(value) {
    return { color: normalizeHex(value || "#F2D98A", "#F2D98A") };
  }

  function noteAdapter(element, node, context = {}) {
    const notePaletteColor = typeof context.notePaletteColor === "function" ? context.notePaletteColor : defaultNotePaletteColor;
    const markdownToHtml = typeof context.markdownToHtml === "function" ? context.markdownToHtml : defaultMarkdownToHtml;
    const noteColor = notePaletteColor(node.color || node.fill);
    const color = noteColor?.color || defaultNotePaletteColor().color;
    element.style.setProperty("--note-bg", color);
    element.style.background = `linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 52%, rgba(0, 0, 0, 0.05) 100%), ${color}`;
    element.innerHTML = `<div class="note-content" spellcheck="false">${markdownToHtml(node.content || "") || "<p><br></p>"}</div>`;
    return { handled: true, adapterId: "note", bind: "noteContent" };
  }

  function frameAdapter(element, node, context = {}) {
    const markdownToHtml = typeof context.markdownToHtml === "function" ? context.markdownToHtml : defaultMarkdownToHtml;
    const parts = frameContentParts(node?.content || "Frame");
    element.innerHTML = `
    <div class="frame-title" spellcheck="false" title="Double-click to rename frame">${escapeHtml(parts.title)}</div>
    <div class="frame-content" spellcheck="false">${markdownToHtml(parts.body)}</div>
  `;
    return { handled: true, adapterId: "frame", bind: "frameContent" };
  }

  function defaultRenderPlayingCardSvg(card, options = {}) {
    return options.back
      ? `<span class="playing-card-fallback back">Card</span>`
      : `<span class="playing-card-fallback">${escapeHtml(card?.rank || card?.id || "Card")}</span>`;
  }

  function deckRemainingCount(node = {}, context = {}) {
    if (typeof context.remainingCardsForDeck === "function") {
      const remaining = context.remainingCardsForDeck(node.id, node);
      if (Array.isArray(remaining)) return remaining.length;
      const count = Number(remaining);
      return Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
    }
    if (Array.isArray(node.remainingCards)) return node.remainingCards.length;
    const count = Number(node.remaining ?? node.count ?? 0);
    return Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
  }

  function deckTargetLabel(node = {}, context = {}) {
    const client = context.client || {};
    const target = typeof context.dealTargetForDeck === "function"
      ? context.dealTargetForDeck(node.id, node) || {}
      : {};
    if (target.clientId && target.clientId === client.id) return "Me";
    return target.name || node.targetName || "Guest";
  }

  function deckAdapter(element, node, context = {}) {
    const renderPlayingCardSvg = typeof context.renderPlayingCardSvg === "function"
      ? context.renderPlayingCardSvg
      : defaultRenderPlayingCardSvg;
    const remaining = deckRemainingCount(node, context);
    const targetText = deckTargetLabel(node, context);
    element.innerHTML = `
    <button class="deck-hit" type="button" aria-label="Card deck">
      <span class="deck-card deck-card-ghost one" aria-hidden="true">${renderPlayingCardSvg(null, { back: true })}</span>
      <span class="deck-card deck-card-ghost two" aria-hidden="true">${renderPlayingCardSvg(null, { back: true })}</span>
      <span class="deck-card deck-card-top" aria-hidden="true">${renderPlayingCardSvg(null, { back: true })}</span>
      <span class="deck-count">${remaining}</span>
      <span class="deck-target">${escapeHtml(targetText)}</span>
    </button>
  `;
    return { handled: true, adapterId: "deck", bind: "deckControls" };
  }

  function cardAdapter(element, node, context = {}) {
    const client = context.client || {};
    const canSeeCard = typeof context.canSeeCard === "function" ? context.canSeeCard : () => true;
    const playingCardDefinition = typeof context.playingCardDefinition === "function"
      ? context.playingCardDefinition
      : (code) => (code ? { id: code, rank: code } : null);
    const renderPlayingCardSvg = typeof context.renderPlayingCardSvg === "function"
      ? context.renderPlayingCardSvg
      : defaultRenderPlayingCardSvg;
    const visible = Boolean(canSeeCard(node));
    const card = playingCardDefinition(node.card);
    const targetName = node.targetName || (node.target === client.id ? client.name : "");
    const ownerName = node.ownerName || "";
    const chip = node.visibility === "private"
      ? `<span class="card-privacy-chip">${escapeHtml(visible ? (targetName || "Private") : "Private")}</span>`
      : ownerName
        ? `<span class="card-privacy-chip public">${escapeHtml(ownerName)}</span>`
        : "";
    element.innerHTML = `
    <div class="playing-card-render ${visible ? "" : "hidden-face"}">
      ${visible && card ? renderPlayingCardSvg(card) : renderPlayingCardSvg(null, { back: true })}
      ${chip}
    </div>
  `;
    return { handled: true, adapterId: "card" };
  }

  function pokerTableAdapter(element, node, context = {}) {
    const renderPokerTableHtml = typeof context.renderPokerTableHtml === "function"
      ? context.renderPokerTableHtml
      : (nextNode) => `<section class="poker-table-render"><header><span>Poker</span><strong>${escapeHtml(nextNode.stage || "preflop")}</strong></header></section>`;
    element.innerHTML = renderPokerTableHtml(node, context.pokerState || {});
    return { handled: true, adapterId: "poker-table", bind: "pokerTableControls" };
  }

  function chipStackAdapter(element, node, context = {}) {
    const renderChipStackHtml = typeof context.renderChipStackHtml === "function"
      ? context.renderChipStackHtml
      : (nextNode) => `<section class="poker-chip-stack-render"><strong>${escapeHtml(nextNode.amount || "0")}</strong></section>`;
    element.innerHTML = renderChipStackHtml(node);
    return { handled: true, adapterId: "chip-stack" };
  }

  function assignmentTargetForNode(node = {}) {
    return {
      name: node.assigneeName || node.to || "Me",
      avatar: node.assigneeAvatar || "",
      color: node.assigneeColor || "#7C3AED",
    };
  }

  function defaultAvatarHtml(icon) {
    const label = escapeAttr(icon || "avatar");
    return `<span class="avatar-icon" aria-hidden="true">${label.slice(0, 1).toUpperCase() || "A"}</span>`;
  }

  function assignAdapter(element, node, context = {}) {
    const targetForNode = typeof context.assignmentTargetForNode === "function" ? context.assignmentTargetForNode : assignmentTargetForNode;
    const avatarHtml = typeof context.avatarHtml === "function" ? context.avatarHtml : defaultAvatarHtml;
    const assignMarkdownToHtml = typeof context.assignMarkdownToHtml === "function" ? context.assignMarkdownToHtml : defaultMarkdownToHtml;
    const target = targetForNode(node) || assignmentTargetForNode(node);
    const status = String(node.status || node.state || "todo").replace(/[_-]+/g, " ");
    element.innerHTML = `
    <div class="assign-card-render">
      <div class="assign-card-topline">
        <span class="assign-card-chip" style="--person-color: ${escapeAttr(target.color)}">${avatarHtml(target.avatar)}${escapeHtml(target.name)}</span>
        <span class="assign-card-status">${escapeHtml(status)}</span>
      </div>
      <div class="assign-card-body">${assignMarkdownToHtml(node.content || "Task")}</div>
    </div>
    <button class="assign-edge-tab table-edge-tab table-edge-tab-row table-edge-tab-bottom" type="button" title="Add task below. Hold Alt to remove." aria-label="Add task below. Hold Alt to remove."></button>
  `;
    return { handled: true, adapterId: "assign", bind: "assignmentControls" };
  }

  function commentTargetId(node) {
    if (!node || node.type !== "comment") return "";
    const explicit = String(node.target || node.targetId || "").trim();
    if (/^[A-Za-z][\w-]*$/.test(explicit)) return explicit;
    const anchor = String(node.anchor || "").trim();
    const match = anchor.match(/^([A-Za-z][\w-]*)\.[A-Za-z]+/);
    return match ? match[1] : "";
  }

  function commentReplyItems(repliesSource) {
    return String(repliesSource || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = line.match(/^-\s+\*\*([^*]+)\*\*:\s*(.*)$/);
        if (match) return { author: match[1].trim(), text: match[2].trim() };
        return { author: "", text: line.replace(/^-\s*/, "") };
      });
  }

  function commentContentParts(content) {
    const raw = String(content || "").replace(/\r\n/g, "\n").trim();
    const marker = raw.match(/^---\s*replies\s*$/im);
    if (!marker) return { body: raw, replies: [] };
    const body = raw.slice(0, marker.index).trim();
    const repliesSource = raw.slice(marker.index + marker[0].length).trim();
    return { body, replies: commentReplyItems(repliesSource) };
  }

  function defaultCommentTimecodeLabel(node = {}) {
    const raw = Number(node.timecode ?? node.time ?? node.atTime);
    if (!Number.isFinite(raw) || raw < 0) return "";
    const total = Math.max(0, Math.floor(raw));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const pair = (number) => String(number).padStart(2, "0");
    return hours ? `${pair(hours)}:${pair(minutes)}:${pair(seconds)}` : `${pair(minutes)}:${pair(seconds)}`;
  }

  function renderCommentRepliesHtml(replies = [], markdownToHtml = defaultMarkdownToHtml) {
    if (!replies.length) return `<div class="comment-reply-list empty"></div>`;
    const items = replies
      .map((reply) => {
        const author = reply.author ? `<strong>${escapeHtml(reply.author)}</strong>` : "";
        const text = markdownToHtml(reply.text || "") || "<p><br></p>";
        return `<div class="comment-reply">${author}<div class="comment-reply-text">${text}</div></div>`;
      })
      .join("");
    return `<div class="comment-reply-list">${items}</div>`;
  }

  function commentAdapter(element, node, context = {}) {
    const markdownToHtml = typeof context.markdownToHtml === "function" ? context.markdownToHtml : defaultMarkdownToHtml;
    const timecodeLabelForNode = typeof context.commentTimecodeLabel === "function" ? context.commentTimecodeLabel : defaultCommentTimecodeLabel;
    const author = node.author || node.authorName || context.clientName || "Comment";
    const status = commentIsClosed(node) ? "closed" : "open";
    const ready = commentIsReady(node);
    const parts = commentContentParts(node.content || "New comment");
    const body = markdownToHtml(parts.body || "New comment") || "<p>New comment</p>";
    const target = commentTargetId(node);
    const targetLabel = target ? `<span class="comment-target">#${escapeHtml(target)}</span>` : "";
    const timecodeLabel = timecodeLabelForNode(node);
    const timecodeChip = timecodeLabel ? `<span class="comment-timecode">${escapeHtml(timecodeLabel)}</span>` : "";
    toggleClass(element, "closed", commentIsClosed(node));
    toggleClass(element, "ready", ready);
    toggleClass(element, "timecode-comment", Boolean(timecodeLabel));
    element.innerHTML = `
    <section class="comment-card-render${commentIsClosed(node) ? " is-closed" : ""}${ready ? " is-ready" : ""}${timecodeLabel ? " has-timecode" : ""}" aria-label="Comment">
      <header class="comment-card-header">
        <span class="comment-marker" aria-hidden="true"></span>
        <span class="comment-author">${escapeHtml(author)}</span>
        ${targetLabel}
        ${timecodeChip}
        <span class="comment-status">${escapeHtml(status)}</span>
        <button class="comment-action comment-ready-action" type="button" data-comment-action="ready" aria-pressed="${ready ? "true" : "false"}">${ready ? "Revoke" : "Ready"}</button>
        <button class="comment-action comment-close-action" type="button" data-comment-action="close">${commentIsClosed(node) ? "Reopen" : "Close"}</button>
      </header>
      <div class="comment-body" spellcheck="false">${body}</div>
      <div class="comment-replies">
        ${renderCommentRepliesHtml(parts.replies, markdownToHtml)}
        <div class="comment-reply-row">
          <div class="comment-reply-input" data-comment-reply-input contenteditable="true" spellcheck="false" aria-label="Reply"></div>
          <button class="comment-reply-submit" type="button" data-comment-action="reply">Reply</button>
        </div>
      </div>
    </section>
  `;
    return { handled: true, adapterId: "comment", bind: "commentContent" };
  }

  function updateAssignElement(element, node = {}, context = {}) {
    if (!element || node.type !== "assign") return { handled: false, adapterId: "assign" };
    if (element.querySelector?.('[contenteditable="true"]')) return { handled: false, adapterId: "assign" };
    const body = element.querySelector?.(".assign-card-body");
    if (body?.isContentEditable) return { handled: false, adapterId: "assign" };
    applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
    return assignAdapter(element, node, context);
  }

  const staticNodeAdapters = Object.freeze({
    origin: Object.freeze({ type: "origin", render: originAdapter }),
    note: Object.freeze({ type: "note", render: noteAdapter }),
    text: Object.freeze({ type: "text", render: textAdapter }),
    frame: Object.freeze({ type: "frame", render: frameAdapter }),
    deck: Object.freeze({ type: "deck", render: deckAdapter }),
    card: Object.freeze({ type: "card", render: cardAdapter }),
    "poker-table": Object.freeze({ type: "poker-table", render: pokerTableAdapter }),
    "chip-stack": Object.freeze({ type: "chip-stack", render: chipStackAdapter }),
    table: Object.freeze({ type: "table", render: tableAdapter }),
    math: Object.freeze({ type: "math", render: mathAdapter }),
    ink: Object.freeze({ type: "ink", render: inkAdapter }),
    pdf: Object.freeze({ type: "pdf", render: pdfAdapter }),
    media: Object.freeze({ type: "media", render: mediaAdapter }),
    shape: Object.freeze({ type: "shape", render: shapeAdapter }),
    viz: Object.freeze({ type: "viz", render: vizAdapter }),
    assign: Object.freeze({ type: "assign", render: assignAdapter }),
    comment: Object.freeze({ type: "comment", render: commentAdapter }),
  });

  function staticNodeAdapterFor(type) {
    return staticNodeAdapters[String(type || "")] || null;
  }

  function renderStaticNodeContent(element, node = {}, context = {}) {
    const adapter = staticNodeAdapterFor(node.type);
    if (!adapter && isPluginNode(node)) return pluginAdapter(element, node, context);
    if (!adapter) return { handled: false, adapterId: "" };
    const missingByInstallState = maybeRenderMissingPluginNode(element, node, context);
    if (missingByInstallState) return missingByInstallState;
    return adapter.render(element, node, context);
  }

  function updateStaticNodeElement(element, node = {}, context = {}) {
    const adapter = staticNodeAdapterFor(node.type);
    if (!element) return { handled: false, adapterId: "" };
    if (!adapter && isPluginNode(node)) {
      applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
      return pluginAdapter(element, node, context);
    }
    if (!adapter) return { handled: false, adapterId: "" };
    applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
    const missingByInstallState = maybeRenderMissingPluginNode(element, node, context);
    if (missingByInstallState) return missingByInstallState;
    return adapter.render(element, node, context);
  }

  function updateNodeShellElement(element, node = {}, context = {}) {
    if (!element || !node?.id) return { handled: false, adapterId: "shell" };
    applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
    return { handled: true, adapterId: "shell" };
  }

  function updateTableTrackPreview(grid, axis, sizes = []) {
    if (!grid) return false;
    if (axis === "col") {
      grid.style.gridTemplateColumns = gridTemplatePx(sizes);
      grid.dataset.colWidths = formatTrackSizes(sizes);
    } else {
      grid.style.gridTemplateRows = gridTemplatePx(sizes);
      grid.dataset.rowHeights = formatTrackSizes(sizes);
    }
    let position = 0;
    grid.querySelectorAll?.(`.table-track-handle.${axis}`)?.forEach((handle, handleIndex) => {
      position += Number(sizes[handleIndex]) || 0;
      handle.style[axis === "col" ? "left" : "top"] = `${roundCoord(position)}px`;
    });
    return true;
  }

  function syncTableScrollIndicator(element, view, html) {
    if (html === undefined) return;
    element.querySelectorAll?.(".table-scroll-indicator")?.forEach((indicator) => indicator.remove?.());
    if (!html) return;
    const target = view === "titled"
      ? element.querySelector?.(".table-title")
      : element.querySelector?.(".table-grid");
    if (!target?.insertAdjacentHTML) return;
    target.insertAdjacentHTML(view === "titled" ? "beforeend" : "beforebegin", html);
  }

  function tableModeContext(context = {}) {
    return {
      view: context.view === "plain" ? "plain" : "titled",
      display: context.display === "compact" ? "compact" : "full",
    };
  }

  function applyTableShell(element, node = {}, context = {}) {
    const { view, display } = tableModeContext(context);
    applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
    toggleClass(element, "table-plain", view === "plain");
    toggleClass(element, "table-titled", view === "titled");
    toggleClass(element, "table-compact", display === "compact");
    toggleClass(element, "table-full", display === "full");
    return { view, display };
  }

  function tableAdapter(element, node = {}, context = {}) {
    if (typeof context.html !== "string") return { handled: false, adapterId: "table" };
    applyTableShell(element, node, context);
    element.innerHTML = context.html;
    return { handled: true, adapterId: "table", bind: "tableContent" };
  }

  function updateTableLayoutElement(element, node = {}, context = {}) {
    if (!element || node.type !== "table") return { handled: false, adapterId: "table-layout" };
    const grid = element.querySelector?.(".table-grid");
    if (!grid) return { handled: false, adapterId: "table-layout" };
    const colWidths = Array.isArray(context.colWidths) ? context.colWidths : [];
    const rowHeights = Array.isArray(context.rowHeights) ? context.rowHeights : [];
    if (!colWidths.length || !rowHeights.length) return { handled: false, adapterId: "table-layout" };
    const { view } = applyTableShell(element, node, context);
    updateTableTrackPreview(grid, "col", colWidths);
    updateTableTrackPreview(grid, "row", rowHeights);
    syncTableScrollIndicator(element, view, context.scrollIndicatorHtml);
    return { handled: true, adapterId: "table-layout" };
  }

  function updateTableContentElement(element, node = {}, context = {}) {
    if (!element || node.type !== "table") return { handled: false, adapterId: "table-content" };
    if (element.querySelector?.('[contenteditable="true"]')) return { handled: false, adapterId: "table-content" };
    if (typeof context.html !== "string") return { handled: false, adapterId: "table-content" };
    const previousGrid = element.querySelector?.(".table-grid");
    const scrollLeft = previousGrid?.scrollLeft || 0;
    const scrollTop = previousGrid?.scrollTop || 0;
    applyTableShell(element, node, context);
    element.innerHTML = context.html;
    if (context.preserveScroll !== false) {
      const nextGrid = element.querySelector?.(".table-grid");
      if (nextGrid) {
        nextGrid.scrollLeft = scrollLeft;
        nextGrid.scrollTop = scrollTop;
      }
    }
    return { handled: true, adapterId: "table-content" };
  }

  function defaultTextFontStack(value) {
    return String(value || "inter");
  }

  function applyTextStyleTokens(element, node = {}, context = {}) {
    const textFontStack = typeof context.textFontStack === "function" ? context.textFontStack : defaultTextFontStack;
    if (node.color) element.style.setProperty("--text-color", normalizeHex(node.color));
    else element.style.removeProperty?.("--text-color");
    element.style.setProperty("--text-size", `${Math.max(10, asFiniteNumber(node.fontSize || node.textSize || 28, 28))}px`);
    element.style.setProperty("--text-weight", String(node.weight || 600));
    element.style.setProperty("--text-align", node.align || "left");
    element.style.setProperty("--text-font", textFontStack(node.font || "inter"));
  }

  function textAdapter(element, node, context = {}) {
    const textMarkdownToHtml = typeof context.textMarkdownToHtml === "function" ? context.textMarkdownToHtml : defaultTextMarkdownToHtml;
    applyTextStyleTokens(element, node, context);
    element.innerHTML = `<div class="text-content" spellcheck="false">${textMarkdownToHtml(node.content || "Text")}</div>`;
    return { handled: true, adapterId: "text", bind: "textContent" };
  }

  function updateTextStyleElement(element, node = {}, context = {}) {
    if (!element || node.type !== "text") return { handled: false, adapterId: "text-style" };
    applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
    applyTextStyleTokens(element, node, context);
    return { handled: true, adapterId: "text-style" };
  }

  function defaultMarkdownToHtml(value) {
    const text = escapeHtml(value || "");
    return text ? `<p>${text}</p>` : "";
  }

  function defaultTextMarkdownToHtml(value) {
    const content = String(value || "Text").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    return content
      .split("\n")
      .map((line) => `<div class="text-line">${line ? escapeHtml(line) : "<br>"}</div>`)
      .join("");
  }

  function defaultMathBlockHtml(value) {
    return `<div class="math-block">${escapeHtml(value || "")}</div>`;
  }

  function frameContentParts(content) {
    const lines = String(content || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    const title = (lines.shift() || "Frame").trim() || "Frame";
    return {
      title,
      body: lines.join("\n").trim(),
    };
  }

  function updateRichContentElement(element, node = {}, context = {}) {
    if (!element || !node?.type) return { handled: false, adapterId: "rich-content" };
    const markdownToHtml = typeof context.markdownToHtml === "function" ? context.markdownToHtml : defaultMarkdownToHtml;
    const textMarkdownToHtml = typeof context.textMarkdownToHtml === "function" ? context.textMarkdownToHtml : defaultTextMarkdownToHtml;
    const mathBlockHtml = typeof context.mathBlockHtml === "function" ? context.mathBlockHtml : defaultMathBlockHtml;
    if (node.type === "text") {
      const target = element.querySelector?.(".text-content");
      if (!target || target.isContentEditable) return { handled: false, adapterId: "rich-content" };
      target.innerHTML = textMarkdownToHtml(node.content || "");
      return { handled: true, adapterId: "rich-content" };
    }
    if (node.type === "note") {
      const target = element.querySelector?.(".note-content");
      if (!target || target.isContentEditable) return { handled: false, adapterId: "rich-content" };
      target.innerHTML = markdownToHtml(node.content || "") || "<p><br></p>";
      return { handled: true, adapterId: "rich-content" };
    }
    if (node.type === "math") {
      const target = element.querySelector?.(".math-content");
      if (!target || target.isContentEditable) return { handled: false, adapterId: "rich-content" };
      target.innerHTML = mathBlockHtml(node.content || "");
      return { handled: true, adapterId: "rich-content" };
    }
    if (node.type === "frame") {
      const title = element.querySelector?.(".frame-title");
      const body = element.querySelector?.(".frame-content");
      if (!title || !body || title.isContentEditable || body.isContentEditable) {
        return { handled: false, adapterId: "rich-content" };
      }
      const parts = frameContentParts(node.content || "Frame");
      title.textContent = parts.title;
      body.innerHTML = markdownToHtml(parts.body);
      return { handled: true, adapterId: "rich-content" };
    }
    return { handled: false, adapterId: "rich-content" };
  }

  function commentIsClosed(node = {}) {
    return String(node.status || "open").toLowerCase() === "closed";
  }

  function commentIsReady(node = {}) {
    return String(node.ready || "").toLowerCase() === "true";
  }

  function updateCommentElement(element, node = {}, context = {}) {
    if (!element || node.type !== "comment") return { handled: false, adapterId: "comment" };
    const body = element.querySelector?.(".comment-body");
    if (body?.isContentEditable) return { handled: false, adapterId: "comment" };
    applyNodeShellDescriptor(element, nodeShellDescriptor(node, context));
    const result = commentAdapter(element, node, context);
    return { handled: result.handled, adapterId: result.adapterId };
  }

  function bindPdfNodeContent(element, node = {}, context = {}) {
    const updatePdfReader = typeof context.updatePdfReader === "function" ? context.updatePdfReader : null;
    const renderPdfReader = typeof context.renderPdfReader === "function" ? context.renderPdfReader : null;
    if (!updatePdfReader) return { handled: false, adapterId: "pdf" };
    element.querySelectorAll?.("[data-pdf-action]")?.forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const action = button.dataset.pdfAction;
        const page = pdfReaderPage(node);
        if (action === "mode-scroll") updatePdfReader(node, "scroll", page);
        if (action === "mode-page") updatePdfReader(node, "page", page);
        if (action === "previous-page") updatePdfReader(node, "page", Math.max(1, page - 1));
        if (action === "next-page") updatePdfReader(node, "page", page + 1);
      });
    });
    renderPdfReader?.(element, node);
    return { handled: true, adapterId: "pdf" };
  }

  function bindVizNodeContent(element, node = {}, context = {}) {
    const bindVisualizationPartInteractions = typeof context.bindVisualizationPartInteractions === "function"
      ? context.bindVisualizationPartInteractions
      : null;
    if (!bindVisualizationPartInteractions) return { handled: false, adapterId: "viz" };
    bindVisualizationPartInteractions(element, node);
    return { handled: true, adapterId: "viz" };
  }

  function bindAssignNodeContent(element, node = {}, context = {}) {
    const bindAssignmentCardInteractions = typeof context.bindAssignmentCardInteractions === "function"
      ? context.bindAssignmentCardInteractions
      : null;
    if (!bindAssignmentCardInteractions) return { handled: false, adapterId: "assign" };
    bindAssignmentCardInteractions(element, node);
    return { handled: true, adapterId: "assign" };
  }

  function bindNoteNodeContent(element, node = {}, context = {}) {
    const bindNoteContentInteractions = typeof context.bindNoteContentInteractions === "function"
      ? context.bindNoteContentInteractions
      : null;
    if (!bindNoteContentInteractions) return { handled: false, adapterId: "note" };
    bindNoteContentInteractions(element, node);
    return { handled: true, adapterId: "note" };
  }

  function bindFrameNodeContent(element, node = {}, context = {}) {
    const bindFrameContentInteractions = typeof context.bindFrameContentInteractions === "function"
      ? context.bindFrameContentInteractions
      : null;
    if (!bindFrameContentInteractions) return { handled: false, adapterId: "frame" };
    bindFrameContentInteractions(element, node);
    return { handled: true, adapterId: "frame" };
  }

  function bindDeckNodeContent(element, node = {}, context = {}) {
    const startDeckDealDrag = typeof context.startDeckDealDrag === "function"
      ? context.startDeckDealDrag
      : null;
    const surface = element?.querySelector?.(".deck-hit");
    if (!startDeckDealDrag || !surface) return { handled: false, adapterId: "deck" };
    surface.addEventListener("pointerdown", (event) => startDeckDealDrag(event, node));
    surface.addEventListener("click", (event) => event.stopPropagation());
    return { handled: true, adapterId: "deck" };
  }

  function bindCommentNodeContent(element, node = {}, context = {}) {
    const bindCommentContentInteractions = typeof context.bindCommentContentInteractions === "function"
      ? context.bindCommentContentInteractions
      : null;
    if (!bindCommentContentInteractions) return { handled: false, adapterId: "comment" };
    bindCommentContentInteractions(element, node);
    return { handled: true, adapterId: "comment" };
  }

  function bindTextNodeContent(element, node = {}, context = {}) {
    const bindTextContentInteractions = typeof context.bindTextContentInteractions === "function"
      ? context.bindTextContentInteractions
      : null;
    if (!bindTextContentInteractions) return { handled: false, adapterId: "text" };
    bindTextContentInteractions(element, node);
    return { handled: true, adapterId: "text" };
  }

  function bindTableNodeContent(element, node = {}, context = {}) {
    const bindTableContentInteractions = typeof context.bindTableContentInteractions === "function"
      ? context.bindTableContentInteractions
      : null;
    if (!bindTableContentInteractions) return { handled: false, adapterId: "table" };
    bindTableContentInteractions(element, node);
    return { handled: true, adapterId: "table" };
  }

  function bindMediaNodeContent(element, node = {}, context = {}) {
    const bindMediaPlaybackInteractions = typeof context.bindMediaPlaybackInteractions === "function"
      ? context.bindMediaPlaybackInteractions
      : null;
    if (!bindMediaPlaybackInteractions) return { handled: false, adapterId: "media" };
    bindMediaPlaybackInteractions(element, node);
    return { handled: true, adapterId: "media" };
  }

  function bindPokerTableNodeContent(element, node = {}, context = {}) {
    const bindPokerTableControls = typeof context.bindPokerTableControls === "function"
      ? context.bindPokerTableControls
      : null;
    if (!bindPokerTableControls) return { handled: false, adapterId: "poker-table" };
    bindPokerTableControls(element, node);
    return { handled: true, adapterId: "poker-table" };
  }

  function bindChipStackNodeContent(element, node = {}, context = {}) {
    const bindChipStackControls = typeof context.bindChipStackControls === "function"
      ? context.bindChipStackControls
      : null;
    if (!bindChipStackControls) return { handled: false, adapterId: "chip-stack" };
    bindChipStackControls(element, node);
    return { handled: true, adapterId: "chip-stack" };
  }

  function bindNodeContent(element, node = {}, context = {}) {
    if (node.type === "note") return bindNoteNodeContent(element, node, context);
    if (node.type === "frame") return bindFrameNodeContent(element, node, context);
    if (node.type === "deck") return bindDeckNodeContent(element, node, context);
    if (node.type === "comment") return bindCommentNodeContent(element, node, context);
    if (node.type === "text") return bindTextNodeContent(element, node, context);
    if (node.type === "table") return bindTableNodeContent(element, node, context);
    if (node.type === "pdf") return bindPdfNodeContent(element, node, context);
    if (node.type === "media") return bindMediaNodeContent(element, node, context);
    if (node.type === "poker-table") return bindPokerTableNodeContent(element, node, context);
    if (node.type === "chip-stack") return bindChipStackNodeContent(element, node, context);
    if (node.type === "viz") return bindVizNodeContent(element, node, context);
    if (node.type === "assign") return bindAssignNodeContent(element, node, context);
    return { handled: false, adapterId: "" };
  }

  function createRenderAdapterRegistry() {
    return {
      applyNodeShellDescriptor,
      bindNodeContent,
      createNodeElement,
      nodeShellDescriptor,
      renderStaticNodeContent,
      staticNodeAdapterFor,
      updateTableLayoutElement,
      updateTableContentElement,
      updateNodeShellElement,
      updateRichContentElement,
      updateCommentElement,
      updateAssignElement,
      updateStaticNodeElement,
      updateTextStyleElement,
    };
  }

  return {
    applyNodeShellDescriptor,
    bindNodeContent,
    createNodeElement,
    createRenderAdapterRegistry,
    nodeShellDescriptor,
    renderStaticNodeContent,
    staticNodeAdapterFor,
    updateTableLayoutElement,
    updateTableContentElement,
    updateNodeShellElement,
    updateRichContentElement,
    updateCommentElement,
    updateAssignElement,
    updateStaticNodeElement,
    updateTextStyleElement,
  };
});
