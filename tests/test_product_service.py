import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import grpc
import pytest

from services.db import InMemoryDB
from services.product_service.main import ProductService
import proto.product_pb2 as product_pb2


class DummyContext:
    def __init__(self):
        self.code = None
        self.details = None

    def set_code(self, code):
        self.code = code

    def set_details(self, details):
        self.details = details


@pytest.fixture(autouse=True)
def clear_db():
    InMemoryDB.get_instance("product_service").clear()


def test_crud():
    svc = ProductService()
    ctx = DummyContext()

    resp = svc.CreateProduct(product_pb2.CreateProductRequest(
        name="Widget", price=9.99, stock=100, category="gadgets",
    ), ctx)
    pid = resp.id
    assert resp.name == "Widget"
    assert resp.price == 9.99

    got = svc.GetProduct(product_pb2.GetProductRequest(id=pid), ctx)
    assert got.name == "Widget"

    updated = svc.UpdateProduct(product_pb2.UpdateProductRequest(id=pid, price=14.99), ctx)
    assert updated.price == 14.99

    items, total = InMemoryDB.get_instance("product_service").list_items("products")
    assert total == 1
