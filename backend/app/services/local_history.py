"""Local, account-free prediction history. No images or personal details are stored."""
from contextlib import closing
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sqlite3

def _connect():
    path = Path((os.getenv("AGRI_HISTORY_DB") or str(Path(__file__).resolve().parents[2] / "history.sqlite3")))
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=5)
    connection.execute("CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, result TEXT NOT NULL, created_at TEXT NOT NULL)")
    return connection

def record_result(kind, result):
    try:
        with closing(_connect()) as connection, connection:
            connection.execute("INSERT INTO history (kind, result, created_at) VALUES (?, ?, ?)",
                               (kind, json.dumps(result, allow_nan=False), datetime.now(timezone.utc).isoformat()))
        return True
    except (sqlite3.Error, OSError, ValueError):
        return False

def recent_results():
    try:
        with closing(_connect()) as connection:
            rows = connection.execute("SELECT id, kind, result, created_at FROM history ORDER BY id DESC LIMIT 30").fetchall()
        return {"available": True, "results": [{"id": row_id, "kind": kind, "result": json.loads(result), "created_at": created}
                                               for row_id, kind, result, created in rows]}
    except (sqlite3.Error, OSError, ValueError):
        return {"available": False, "results": [], "message": "Local history is unavailable."}

def delete_result(item_id: int):
    try:
        with closing(_connect()) as connection, connection:
            cursor = connection.execute("DELETE FROM history WHERE id = ?", (item_id,))
        return cursor.rowcount > 0
    except (sqlite3.Error, OSError):
        return None

def clear_results():
    try:
        with closing(_connect()) as connection, connection:
            cursor = connection.execute("DELETE FROM history")
        return cursor.rowcount
    except (sqlite3.Error, OSError):
        return None
