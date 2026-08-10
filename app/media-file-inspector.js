(function initMediaFileInspectorModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCMediaFileInspector = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createMediaFileInspectorModule() {
  const MAX_MP4_SCAN_BYTES = 160 * 1024 * 1024;
  const CONTAINER_TYPES = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "udta", "meta"]);

  function isMp4File(file = {}) {
    const name = String(file.name || "");
    const type = String(file.type || "").toLowerCase();
    return type.includes("mp4") || /\.m4v$/i.test(name) || /\.mp4$/i.test(name);
  }

  async function inspectFile(file = {}) {
    if (!isMp4File(file) || typeof file.arrayBuffer !== "function") {
      return { hasAudio: false, inspected: false, reason: "unsupported" };
    }
    const size = Number(file.size || 0);
    if (size > MAX_MP4_SCAN_BYTES) {
      return { hasAudio: false, inspected: false, reason: "too-large" };
    }
    try {
      const bytes = await file.arrayBuffer();
      return {
        hasAudio: hasMp4AudioTrackFromBytes(bytes),
        inspected: true,
        reason: "",
      };
    } catch (error) {
      return {
        hasAudio: false,
        inspected: false,
        reason: error?.message || "read-failed",
      };
    }
  }

  function hasMp4AudioTrackFromBytes(input) {
    const bytes = normalizeBytes(input);
    if (!bytes || bytes.byteLength < 8) return false;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return findAudioHandler(view, 0, view.byteLength, 0);
  }

  function normalizeBytes(input) {
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    return null;
  }

  function findAudioHandler(view, start, end, depth) {
    if (depth > 8) return false;
    let offset = Math.max(0, start);
    const limit = Math.min(end, view.byteLength);
    while (offset + 8 <= limit) {
      const atomStart = offset;
      const rawSize = view.getUint32(offset);
      const type = readType(view, offset + 4);
      offset += 8;
      let size = rawSize;
      if (rawSize === 1 && offset + 8 <= limit) {
        const largeSize = Number(view.getBigUint64(offset));
        offset += 8;
        size = largeSize;
      } else if (rawSize === 0) {
        size = limit - atomStart;
      }
      if (!Number.isFinite(size) || size < offset - atomStart || atomStart + size > limit) break;
      const atomEnd = atomStart + size;
      if (type === "hdlr" && readType(view, offset + 8) === "soun") return true;
      if (CONTAINER_TYPES.has(type)) {
        const childStart = type === "meta" ? offset + 4 : offset;
        if (childStart < atomEnd && findAudioHandler(view, childStart, atomEnd, depth + 1)) return true;
      }
      offset = atomEnd;
    }
    return false;
  }

  function readType(view, offset) {
    if (offset + 4 > view.byteLength) return "";
    return String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3),
    );
  }

  function createMediaFileInspector() {
    return {
      inspectFile,
      isMp4File,
      hasMp4AudioTrackFromBytes,
    };
  }

  return {
    createMediaFileInspector,
    hasMp4AudioTrackFromBytes,
    isMp4File,
  };
});
