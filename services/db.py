import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional


class InMemoryDB:
    _instances = {}
    _lock = threading.Lock()

    def __init__(self, name: str):
        self.name = name
        self._data: dict[str, dict] = {}
        self._persist_path: Optional[Path] = None

    @classmethod
    def get_instance(cls, name: str) -> "InMemoryDB":
        with cls._lock:
            if name not in cls._instances:
                cls._instances[name] = cls(name)
            return cls._instances[name]

    def enable_persistence(self, db_path: str) -> None:
        os.makedirs(db_path, exist_ok=True)
        self._persist_path = Path(db_path) / f"{self.name}.json"
        if self._persist_path.exists():
            with open(self._persist_path) as f:
                self._data = json.load(f)

    def insert(self, collection: str, record_id: str, data: dict) -> dict:
        now = datetime.now(timezone.utc).isoformat()
        record = {**data, "id": record_id, "created_at": now, "updated_at": now}
        with self._lock:
            if collection not in self._data:
                self._data[collection] = {}
            self._data[collection][record_id] = record
            self._persist()
        return record

    def get(self, collection: str, record_id: str) -> Optional[dict]:
        return self._data.get(collection, {}).get(record_id)

    def update(self, collection: str, record_id: str, data: dict) -> Optional[dict]:
        with self._lock:
            coll = self._data.get(collection, {})
            if record_id not in coll:
                return None
            now = datetime.now(timezone.utc).isoformat()
            coll[record_id].update({**data, "updated_at": now})
            self._persist()
        return coll[record_id]

    def delete(self, collection: str, record_id: str) -> bool:
        with self._lock:
            coll = self._data.get(collection, {})
            if record_id not in coll:
                return False
            del coll[record_id]
            self._persist()
        return True

    def list_items(self, collection: str, page: int = 1, page_size: int = 20) -> tuple[list[dict], int]:
        coll = self._data.get(collection, {})
        items = list(coll.values())
        total = len(items)
        start = (page - 1) * page_size
        end = start + page_size
        return items[start:end], total

    def query(self, collection: str, **filters) -> list[dict]:
        coll = self._data.get(collection, {})
        items = list(coll.values())
        for key, value in filters.items():
            items = [i for i in items if i.get(key) == value]
        return items

    def _persist(self) -> None:
        if self._persist_path:
            with open(self._persist_path, "w") as f:
                json.dump(self._data, f, indent=2, default=str)

    def clear(self) -> None:
        with self._lock:
            self._data = {}

    def next_id(self, collection: str) -> str:
        import uuid
        return str(uuid.uuid4())


cls = InMemoryDB
