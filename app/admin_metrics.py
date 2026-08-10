import math


DEFAULT_HISTORY_KEYS = [
    "cpuPercent",
    "memoryPercent",
    "diskPercent",
    "load1m",
    "usersOnline",
    "websocketConnections",
    "opsPerSec",
    "apiP95Ms",
    "staticDeliveryP95Ms",
    "queueSize",
    "egressMbPerMin",
]


def clean_metric_number(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    return round(number, 3)


def rate(count, window_ms, per=1000):
    seconds = max(1, float(window_ms) / per)
    return round(float(count) / seconds, 3)


def average(values):
    clean = [float(value) for value in values if isinstance(value, (int, float)) and math.isfinite(float(value))]
    return round(sum(clean) / len(clean), 3) if clean else 0


def percentile(values, pct):
    clean = sorted(float(value) for value in values if isinstance(value, (int, float)) and math.isfinite(float(value)))
    if not clean:
        return 0
    if len(clean) == 1:
        return round(clean[0], 3)
    position = (len(clean) - 1) * (float(pct) / 100)
    lower = int(math.floor(position))
    upper = int(math.ceil(position))
    if lower == upper:
        return round(clean[lower], 3)
    weight = position - lower
    return round((clean[lower] * (1 - weight)) + (clean[upper] * weight), 3)


def status_from_threshold(value, warning=None, critical=None, inverse=False):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return "unknown"
    if not math.isfinite(number):
        return "unknown"
    if inverse:
        if critical is not None and number <= critical:
            return "critical"
        if warning is not None and number <= warning:
            return "warning"
        return "ok"
    if critical is not None and number >= critical:
        return "critical"
    if warning is not None and number >= warning:
        return "warning"
    return "ok"


def worst_status(*statuses):
    order = {"critical": 3, "warning": 2, "unknown": 1, "ok": 0}
    return max((status or "unknown" for status in statuses), key=lambda status: order.get(status, 1))


def metric_card(current, unit="", status="ok", detail="", peaks=None, precision=1):
    peaks = peaks or {}
    return {
        "current": round(float(current), precision) if isinstance(current, (int, float)) and math.isfinite(float(current)) else current,
        "unit": unit,
        "status": status,
        "detail": detail,
        "peak1h": peaks.get("1h", 0),
        "peak24h": peaks.get("24h", 0),
        "peak7d": peaks.get("7d", 0),
        "peak30d": peaks.get("30d", 0),
    }


def peaks_for_samples(samples, ranges, now_fn):
    stamp = now_fn()
    result = {}
    for range_name, window_ms in ranges.items():
        recent = [sample for sample in samples if int(sample.get("timestamp") or 0) >= stamp - window_ms]
        peaks = {}
        for sample in recent:
            for key, value in (sample.get("metrics") or {}).items():
                if not isinstance(value, (int, float)) or not math.isfinite(float(value)):
                    continue
                peaks[key] = max(float(value), peaks.get(key, float("-inf")))
        result[range_name] = {key: round(value, 3) for key, value in peaks.items() if value != float("-inf")}
    return result


def metric_peaks(peaks, key):
    return {range_name: values.get(key, 0) for range_name, values in peaks.items()}


def history_for_samples(samples, ranges, now_fn, wanted=None):
    wanted = wanted or DEFAULT_HISTORY_KEYS
    stamp = now_fn()
    series_ranges = {}
    for range_name, window_ms in ranges.items():
        recent = [sample for sample in samples if int(sample.get("timestamp") or 0) >= stamp - window_ms]
        step = max(1, math.ceil(len(recent) / 120))
        series = {key: [] for key in wanted}
        for sample in recent[::step]:
            metrics = sample.get("metrics") or {}
            for key in wanted:
                value = metrics.get(key)
                if isinstance(value, (int, float)) and math.isfinite(float(value)):
                    series[key].append({"t": sample.get("timestamp"), "value": round(float(value), 3)})
        series_ranges[range_name] = {"range": range_name, "sampleCount": len(recent), "series": series}
    return {"ranges": series_ranges}
