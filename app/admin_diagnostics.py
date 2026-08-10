DIAGNOSTIC_READS = {
    "client-errors": {"payload_key": "errors"},
    "tool-usage": {"payload_key": "events"},
}


def read_diagnostics_payload(kind, query, *, readers):
    spec = DIAGNOSTIC_READS.get(str(kind or ""))
    if not spec:
        return {"ok": False, "status": 404, "error": "not_found"}
    reader = readers.get(kind)
    if not reader:
        return {"ok": False, "status": 404, "error": "not_found"}
    return {"ok": True, spec["payload_key"]: reader(query)}
