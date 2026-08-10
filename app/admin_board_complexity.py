import admin_metrics


def board_complexity_stats(context, operation_summary, websocket_summary):
    boards = []
    for item in context.board_inventory():
        board_id = str(item.get("boardId") or "")
        preview = item.get("preview") or {}
        counts = preview.get("counts") or {}
        connectors = int(counts.get("arrow") or 0) + int(counts.get("connector") or 0)
        objects = max(0, int(preview.get("total") or 0) - connectors)
        formulas = int(counts.get("formula") or 0) + int(item.get("formulaSignalCount") or 0)
        boards.append({
            "boardId": board_id,
            "workspaceId": item.get("workspaceId") or "default",
            "name": item.get("name") or board_id,
            "fileType": item.get("fileType") or "unknown",
            "sourceAvailable": bool(item.get("sourceAvailable", True)),
            "formatValid": bool(item.get("formatValid", False)),
            "formatErrorCount": int(item.get("formatErrorCount") or 0),
            "formatWarningCount": int(item.get("formatWarningCount") or 0),
            "formatVersion": item.get("formatVersion") or "",
            "objectsCount": objects,
            "connectorsCount": connectors,
            "tablesCount": int(counts.get("table") or 0),
            "formulasCount": formulas,
            "boardSizeBytes": int(item.get("size") or 0),
            "activeUsers": int(websocket_summary["boardUsers"].get(board_id) or 0),
            "opsPerSec": operation_summary["opsPerBoard"].get(board_id, 0),
            "lastSaveDurationMs": 0,
            "lastLoadDurationMs": 0,
        })
    board_sizes = [board["boardSizeBytes"] for board in boards]
    legacy_source_count = len([board for board in boards if board["fileType"] == "legacy"])
    unavailable_source_count = len([board for board in boards if not board["sourceAvailable"]])
    invalid_source_count = len([
        board for board in boards
        if board["sourceAvailable"] and not board["formatValid"]
    ])
    format_error_count = sum(board["formatErrorCount"] for board in boards if board["sourceAvailable"])
    return {
        "largestByObjectCount": max(boards, key=lambda board: board["objectsCount"], default=None),
        "largestByFileSize": max(boards, key=lambda board: board["boardSizeBytes"], default=None),
        "largestByConnectorCount": max(boards, key=lambda board: board["connectorsCount"], default=None),
        "largestByOperationRate": max(boards, key=lambda board: board["opsPerSec"], default=None),
        "legacySourceCount": legacy_source_count,
        "invalidSourceCount": invalid_source_count,
        "unavailableSourceCount": unavailable_source_count,
        "formatErrorCount": format_error_count,
        "formatHealth": {
            "valid": len([board for board in boards if board["sourceAvailable"] and board["formatValid"]]),
            "invalid": invalid_source_count,
            "legacy": legacy_source_count,
            "unavailable": unavailable_source_count,
        },
        "averageBoardSizeBytes": admin_metrics.average(board_sizes),
        "p95BoardSizeBytes": admin_metrics.percentile(board_sizes, 95),
        "p99BoardSizeBytes": admin_metrics.percentile(board_sizes, 99),
        "topHeavyBoards": sorted(
            boards,
            key=lambda board: (board["objectsCount"] + board["connectorsCount"] * 2, board["boardSizeBytes"]),
            reverse=True,
        )[:10],
        "boards": boards,
    }
