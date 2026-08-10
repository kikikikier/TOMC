def _is_number(value):
    try:
        return value is not None and float(value) == float(value)
    except (TypeError, ValueError):
        return False


def _probe(available, detail):
    return {"available": bool(available), "detail": str(detail or "")}


def resource_availability(*, cpu, memory, disk, app, processes, load_average):
    cpu_available = _is_number((cpu or {}).get("percent"))
    memory_available = bool(memory and (memory.get("totalBytes") or 0) > 0)
    disk_available = bool(disk and (disk.get("totalBytes") or 0) > 0)
    app_pid_available = bool((app or {}).get("pid"))
    app_rss_available = bool((app or {}).get("rssBytes"))
    process_list_available = bool(processes)
    load_average_available = bool(load_average)
    probes = {
        "cpu": _probe(cpu_available, "/proc/stat" if cpu_available else "cpu sample unavailable"),
        "memory": _probe(memory_available, "/proc/meminfo" if memory_available else "memory sample unavailable"),
        "disk": _probe(disk_available, (disk or {}).get("path") or "disk sample unavailable"),
        "appProcess": _probe(
            app_pid_available,
            f"pid {(app or {}).get('pid')}" if app_rss_available else "rss unavailable",
        ),
        "processList": _probe(process_list_available, "/proc uid scan" if process_list_available else "process list unavailable"),
        "loadAverage": _probe(load_average_available, "os load average" if load_average_available else "load average unavailable"),
    }
    required = ["cpu", "memory", "disk", "appProcess", "processList", "loadAverage"]
    missing = [name for name in required if not probes[name]["available"]]
    return {
        "available": not missing,
        "status": "ok" if not missing else "partial",
        "missing": missing,
        "probes": probes,
    }
