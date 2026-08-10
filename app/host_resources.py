from pathlib import Path
import os
import re
import shutil
import time


def kb_field_to_bytes(value):
    match = re.match(r"^(\d+)", str(value or "").strip())
    return int(match.group(1)) * 1024 if match else 0


def percent(part, total):
    if not total:
        return 0
    return round((part / total) * 100, 1)


def cpu_percent_between(previous, sample):
    if not previous or not sample:
        return None
    total_delta = sample["total"] - previous["total"]
    idle_delta = sample["idle"] - previous["idle"]
    if total_delta <= 0:
        return None
    return max(0, min(100, round(((total_delta - idle_delta) / total_delta) * 100, 1)))


class HostResourceProbe:
    def __init__(
        self,
        root,
        proc_root="/proc",
        exists_fn=None,
        read_text_fn=None,
        scandir_fn=None,
        disk_usage_fn=None,
        load_average_fn=None,
        username_fn=None,
        pid_fn=None,
        time_fn=None,
    ):
        self.root = root
        self.proc_root = Path(proc_root)
        self.exists_fn = exists_fn or (lambda path: path.exists())
        self.read_text_fn = read_text_fn or (lambda path: path.read_text(encoding="utf-8", errors="replace"))
        self.scandir_fn = scandir_fn or os.scandir
        self.disk_usage_fn = disk_usage_fn or shutil.disk_usage
        self.load_average_fn = load_average_fn or getattr(os, "getloadavg", lambda: [])
        self.username_fn = username_fn or self._username_for_uid
        self.pid_fn = pid_fn or os.getpid
        self.time_fn = time_fn or time.time

    def proc_path(self, *parts):
        path = self.proc_root
        for part in parts:
            path = path / str(part)
        return path

    def load_average(self):
        try:
            return list(self.load_average_fn())
        except (AttributeError, OSError):
            return []

    def read_proc_status(self, pid):
        path = self.proc_path(pid, "status")
        if not self.exists_fn(path):
            return {}
        values = {}
        try:
            for line in self.read_text_fn(path).splitlines():
                if ":" not in line:
                    continue
                key, value = line.split(":", 1)
                values[key.strip()] = value.strip()
        except OSError:
            return {}
        return values

    def read_proc_cpu_times(self):
        path = self.proc_path("stat")
        if not self.exists_fn(path):
            return None
        try:
            first = self.read_text_fn(path).splitlines()[0]
        except (OSError, IndexError):
            return None
        parts = first.split()
        if not parts or parts[0] != "cpu":
            return None
        try:
            values = [int(value) for value in parts[1:]]
        except ValueError:
            return None
        idle = (values[3] if len(values) > 3 else 0) + (values[4] if len(values) > 4 else 0)
        return {"total": sum(values), "idle": idle}

    def cpu_usage_percent(self, previous_sample_fn):
        sample = self.read_proc_cpu_times()
        if not sample:
            return None
        previous = previous_sample_fn(sample)
        return cpu_percent_between(previous, sample)

    def memory_resources(self):
        path = self.proc_path("meminfo")
        if not self.exists_fn(path):
            return None
        info = {}
        try:
            for line in self.read_text_fn(path).splitlines():
                if ":" not in line:
                    continue
                key, value = line.split(":", 1)
                info[key] = kb_field_to_bytes(value)
        except OSError:
            return None
        total = info.get("MemTotal", 0)
        available = info.get("MemAvailable", 0)
        used = max(0, total - available)
        return {
            "totalBytes": total,
            "availableBytes": available,
            "usedBytes": used,
            "percent": percent(used, total),
        }

    def disk_resources(self):
        try:
            usage = self.disk_usage_fn(self.root)
        except OSError:
            return None
        return {
            "path": str(self.root),
            "totalBytes": usage.total,
            "usedBytes": usage.used,
            "freeBytes": usage.free,
            "percent": percent(usage.used, usage.total),
        }

    def processes_by_uid(self, limit=12):
        if not self.exists_fn(self.proc_root):
            return []
        users = {}
        try:
            entries = list(self.scandir_fn(self.proc_root))
        except OSError:
            return []
        for entry in entries:
            if not entry.name.isdigit():
                continue
            status = self.read_proc_status(entry.name)
            uid_text = (status.get("Uid") or "").split()
            if not uid_text:
                continue
            uid = uid_text[0]
            item = users.setdefault(uid, {"uid": uid, "username": self.username_fn(uid), "processes": 0, "rssBytes": 0})
            item["processes"] += 1
            item["rssBytes"] += kb_field_to_bytes(status.get("VmRSS"))
        return sorted(users.values(), key=lambda item: item["rssBytes"], reverse=True)[:limit]

    def app_process_resources(self, started_at):
        pid = self.pid_fn()
        status = self.read_proc_status(pid)
        return {
            "pid": pid,
            "uptimeMs": int((self.time_fn() - started_at) * 1000),
            "rssBytes": kb_field_to_bytes(status.get("VmRSS")),
        }

    @staticmethod
    def _username_for_uid(uid):
        try:
            import pwd

            return pwd.getpwuid(int(uid)).pw_name
        except Exception:
            return str(uid)
