from collections import OrderedDict
import gzip
import threading


class StaticAssetCache:
    def __init__(self, max_entries=64, max_bytes=32 * 1024 * 1024, compressor=None):
        self.max_entries = max(1, int(max_entries))
        self.max_bytes = max(0, int(max_bytes))
        self._compressor = compressor or gzip.compress
        self._entries = OrderedDict()
        self._bytes = 0
        self._hits = 0
        self._misses = 0
        self._evictions = 0
        self._lock = threading.RLock()

    def payload_for(self, file_path, gzip_enabled=False, compresslevel=6):
        return self.payload_result_for(file_path, gzip_enabled=gzip_enabled, compresslevel=compresslevel)["payload"]

    def payload_result_for(self, file_path, gzip_enabled=False, compresslevel=6):
        if not gzip_enabled:
            return {"payload": file_path.read_bytes(), "cacheHit": False, "snapshot": self.snapshot()}

        stat = file_path.stat()
        key = (
            str(file_path.resolve()),
            int(stat.st_mtime_ns),
            int(stat.st_size),
            int(compresslevel),
        )
        with self._lock:
            entry = self._entries.get(key)
            if entry is not None:
                self._entries.move_to_end(key)
                self._hits += 1
                return {"payload": entry, "cacheHit": True, "snapshot": self.snapshot()}
            self._misses += 1

        payload = self._compressor(file_path.read_bytes(), compresslevel=compresslevel)

        with self._lock:
            if len(payload) <= self.max_bytes:
                self._entries[key] = payload
                self._entries.move_to_end(key)
                self._bytes += len(payload)
                self._evict_over_budget()
            snapshot = self.snapshot()
        return {"payload": payload, "cacheHit": False, "snapshot": snapshot}

    def snapshot(self):
        with self._lock:
            return {
                "entries": len(self._entries),
                "bytes": self._bytes,
                "hits": self._hits,
                "misses": self._misses,
                "evictions": self._evictions,
            }

    def _evict_over_budget(self):
        while self._entries and (len(self._entries) > self.max_entries or self._bytes > self.max_bytes):
            _key, payload = self._entries.popitem(last=False)
            self._bytes = max(0, self._bytes - len(payload))
            self._evictions += 1
