(function initMediaPlaybackStateModule(root, factory) {
  const moduleValue = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleValue;
  root.TOMCMediaPlaybackState = moduleValue;
})(typeof globalThis !== "undefined" ? globalThis : window, function createMediaPlaybackStateModule() {
  const DEFAULT_MAX_SYNC_VIDEO_BYTES = 75 * 1024 * 1024;

  function createMediaPlaybackState(options = {}) {
    const now = typeof options.now === "function" ? options.now : () => Date.now();
    const maxSyncVideoBytes = positiveInteger(options.maxSyncVideoBytes, DEFAULT_MAX_SYNC_VIDEO_BYTES);

    function filePolicy(file = {}) {
      const name = String(file.name || "");
      const type = String(file.type || "");
      const size = Math.max(0, Number(file.size) || 0);
      const mp4 = isMp4(name, type);
      const webm = isWebm(name, type);
      const audioUnknown = mp4 && file.audioInspected === false;
      const hasAudio = mp4 && (bool(file.hasAudio) || audioUnknown);
      const mode = mp4 && hasAudio ? "video" : (mp4 || webm ? "loop" : "image");
      if (mode === "video" && size > maxSyncVideoBytes) {
        return { accepted: false, mode, hasAudio, reason: "sync-video-too-large", maxBytes: maxSyncVideoBytes };
      }
      return { accepted: true, mode, hasAudio, reason: "", maxBytes: maxSyncVideoBytes };
    }

    function mediaView(node = {}, optionsForView = {}) {
      const mediaType = optionsForView.media?.type || node.type || "";
      const src = optionsForView.media?.src || node.src || "";
      const mode = normalizeMode(node.mediaMode || node.mode, src, mediaType, node.hasAudio || node.audio);
      const playback = normalizePlayback(node.playback);
      const playhead = seconds(node.playhead, 0);
      const playbackAt = finiteNumber(node.playbackAt, 0);
      const currentNow = finiteNumber(optionsForView.now, now());
      const elapsed = playback === "playing" && playbackAt > 0 ? Math.max(0, (currentNow - playbackAt) / 1000) : 0;
      const currentTime = roundSeconds(playhead + elapsed);
      const volume = clamp(finiteNumber(node.volume, 1), 0, 1);
      const muted = bool(node.muted);
      if (mode === "sync-video") {
        return {
          kind: "sync-video",
          node: { ...node },
          src,
          loop: false,
          controls: true,
          muted,
          volume,
          playback,
          playhead,
          playbackAt,
          currentTime,
          markers: timecodeMarkersForNode(node, optionsForView.comments || []),
        };
      }
      if (isMp4(src, mediaType) || isWebm(src, mediaType) || String(mediaType).startsWith("video/")) {
        return {
          kind: "loop-video",
          node: { ...node },
          src,
          loop: true,
          controls: false,
          muted: true,
          volume: 0,
          playback: "playing",
          playhead: 0,
          playbackAt: 0,
          currentTime: 0,
          markers: [],
        };
      }
      return {
        kind: "image",
        node: { ...node },
        src,
        loop: false,
        controls: false,
        muted: true,
        volume: 0,
        playback: "paused",
        playhead: 0,
        playbackAt: 0,
        currentTime: 0,
        markers: [],
      };
    }

    function createPlaybackOperation(input = {}) {
      const node = input.node || {};
      const action = String(input.action || "").toLowerCase();
      const currentTime = roundSeconds(clampPlaybackTime(input.currentTime, input.duration));
      const previousPlayback = normalizePlayback(node.playback);
      const previousPlayhead = seconds(node.playhead, 0);
      const previousPlaybackAt = finiteNumber(node.playbackAt, 0);
      const previousVolume = clamp(finiteNumber(node.volume, 1), 0, 1);
      const previousMuted = bool(node.muted);
      const playback = action === "play" ? "playing" : action === "pause" ? "paused" : previousPlayback;
      return {
        type: "media.playback",
        objectId: String(node.id || input.objectId || ""),
        previous: {
          playback: previousPlayback,
          playhead: previousPlayhead,
          playbackAt: previousPlaybackAt,
          volume: previousVolume,
          muted: previousMuted,
        },
        playback,
        playhead: currentTime,
        playbackAt: finiteNumber(input.nowMs, now()),
        volume: clamp(finiteNumber(input.volume, previousVolume), 0, 1),
        muted: bool(input.muted),
      };
    }

    return {
      filePolicy,
      mediaView,
      createPlaybackOperation,
      timecodeMarkersForNode,
      maxSyncVideoBytes,
    };
  }

  function normalizeMode(value, src, type, hasAudio) {
    const explicit = String(value || "").toLowerCase();
    if (["video", "sync-video", "player"].includes(explicit)) return "sync-video";
    if (["loop", "gif", "animated"].includes(explicit)) return "loop-video";
    if (isMp4(src, type) && bool(hasAudio)) return "sync-video";
    if (isMp4(src, type) || isWebm(src, type) || String(type || "").startsWith("video/")) return "loop-video";
    return "image";
  }

  function timecodeMarkersForNode(node = {}, comments = []) {
    const targetId = String(node.id || "");
    if (!targetId) return [];
    return (Array.isArray(comments) ? comments : [])
      .filter((comment) => comment?.type === "comment" && String(comment.target || comment.targetId || "") === targetId)
      .map((comment) => {
        const time = seconds(comment.timecode ?? comment.time ?? comment.atTime, NaN);
        if (!Number.isFinite(time) || time < 0) return null;
        const status = String(comment.status || "open").toLowerCase();
        return {
          id: String(comment.id || ""),
          time,
          label: formatTimecode(time),
          text: commentBodyText(comment.content || ""),
          status,
          resolved: status === "closed" || bool(comment.ready),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
  }

  function createImportProps(policy = {}) {
    return {
      mediaMode: policy.mode === "video" ? "video" : policy.mode === "loop" ? "loop" : "",
      hasAudio: policy.hasAudio ? "true" : "false",
    };
  }

  function isMp4(name = "", type = "") {
    return String(type || "").toLowerCase().includes("mp4") || /\.mp4(?:$|[?#])/i.test(String(name || ""));
  }

  function isWebm(name = "", type = "") {
    return String(type || "").toLowerCase().includes("webm") || /\.webm(?:$|[?#])/i.test(String(name || ""));
  }

  function normalizePlayback(value) {
    return String(value || "").toLowerCase() === "playing" ? "playing" : "paused";
  }

  function bool(value) {
    if (value === true) return true;
    if (value === false || value === null || value === undefined) return false;
    return ["true", "1", "yes", "on"].includes(String(value).toLowerCase());
  }

  function finiteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function positiveInteger(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback;
  }

  function seconds(value, fallback = 0) {
    return roundSeconds(finiteNumber(value, fallback));
  }

  function roundSeconds(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number * 1000) / 1000 : 0;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function clampPlaybackTime(value, duration) {
    const time = Math.max(0, finiteNumber(value, 0));
    const max = Number(duration);
    return Number.isFinite(max) && max > 0 ? Math.min(time, max) : time;
  }

  function formatTimecode(value) {
    const total = Math.max(0, Math.floor(Number(value) || 0));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secondsValue = total % 60;
    const pair = (number) => String(number).padStart(2, "0");
    return hours ? `${pair(hours)}:${pair(minutes)}:${pair(secondsValue)}` : `${pair(minutes)}:${pair(secondsValue)}`;
  }

  function commentBodyText(content) {
    const body = String(content || "").replace(/\r\n/g, "\n").split(/^---\s*replies\s*$/im)[0] || "";
    return body.trim().split("\n").map((line) => line.trim()).filter(Boolean).join(" ") || "Comment";
  }

  return {
    createMediaPlaybackState,
    createImportProps,
    timecodeMarkersForNode,
    formatTimecode,
    DEFAULT_MAX_SYNC_VIDEO_BYTES,
  };
});
