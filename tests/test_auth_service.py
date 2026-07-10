import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import grpc
import pytest

from services.db import InMemoryDB
from services.auth_service.main import AuthService
import proto.auth_pb2 as auth_pb2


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
    InMemoryDB.get_instance("auth_service").clear()


def test_register_and_login():
    svc = AuthService()
    ctx = DummyContext()

    reg = svc.Register(auth_pb2.RegisterRequest(
        name="Test", email="test@test.com", password="secret123",
    ), ctx)
    assert reg.user_id
    assert reg.token
    assert reg.name == "Test"

    login = svc.Login(auth_pb2.LoginRequest(
        email="test@test.com", password="secret123",
    ), ctx)
    assert login.token
    assert login.user_id == reg.user_id

    bad = svc.Login(auth_pb2.LoginRequest(
        email="test@test.com", password="wrong",
    ), ctx)
    assert bad.token == ""


def test_validate_token():
    svc = AuthService()
    ctx = DummyContext()
    reg = svc.Register(auth_pb2.RegisterRequest(
        name="V", email="v@v.com", password="p",
    ), ctx)
    valid = svc.ValidateToken(auth_pb2.ValidateTokenRequest(token=reg.token), ctx)
    assert valid.valid
    assert valid.user_id == reg.user_id
