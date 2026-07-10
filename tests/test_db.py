import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from services.db import InMemoryDB


def test_crud():
    db = InMemoryDB("test_db")
    record = db.insert("items", "1", {"name": "foo"})
    assert record["id"] == "1"
    assert record["name"] == "foo"
    assert "created_at" in record

    got = db.get("items", "1")
    assert got["name"] == "foo"

    db.update("items", "1", {"name": "bar"})
    assert db.get("items", "1")["name"] == "bar"

    db.delete("items", "1")
    assert db.get("items", "1") is None


def test_list_items():
    db = InMemoryDB("test_list")
    db.insert("things", "a", {"v": 1})
    db.insert("things", "b", {"v": 2})
    db.insert("things", "c", {"v": 3})
    items, total = db.list_items("things", page=1, page_size=2)
    assert len(items) == 2
    assert total == 3


def test_query():
    db = InMemoryDB("test_query")
    db.insert("cats", "1", {"name": "fluffy", "color": "white"})
    db.insert("cats", "2", {"name": "mittens", "color": "black"})
    results = db.query("cats", color="white")
    assert len(results) == 1
    assert results[0]["name"] == "fluffy"
