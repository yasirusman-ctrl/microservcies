import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import grpc
import pytest

from services.user_service.main import UserService
import proto.user_pb2 as user_pb2


class DummyContext:
    def __init__(self):
        self.code = None
        self.details = None

    def set_code(self, code):
        self.code = code

    def set_details(self, details):
        self.details = details


def ctx():
    return DummyContext()


def test_create_user():
    svc = UserService()
    resp = svc.CreateUser(user_pb2.CreateUserRequest(name="Bob", email="bob@x.com"), ctx())
    assert resp.name == "Bob"
    assert resp.email == "bob@x.com"
    assert resp.id


def test_get_user_not_found():
    svc = UserService()
    c = ctx()
    resp = svc.GetUser(user_pb2.UserRequest(id="nonexistent"), c)
    assert resp.id == ""
    assert c.code == grpc.StatusCode.NOT_FOUND


def test_create_and_list():
    svc = UserService()
    svc.CreateUser(user_pb2.CreateUserRequest(name="A", email="a@x.com"), ctx())
    svc.CreateUser(user_pb2.CreateUserRequest(name="B", email="b@x.com"), ctx())
    resp = svc.ListUsers(user_pb2.ListUsersRequest(page=1, page_size=10), ctx())
    assert resp.total == 2
    assert len(resp.users) == 2


def test_create_and_get():
    svc = UserService()
    created = svc.CreateUser(user_pb2.CreateUserRequest(name="Charlie", email="c@x.com"), ctx())
    resp = svc.GetUser(user_pb2.UserRequest(id=created.id), ctx())
    assert resp.name == "Charlie"


def test_create_and_update():
    svc = UserService()
    created = svc.CreateUser(user_pb2.CreateUserRequest(name="D", email="d@x.com"), ctx())
    updated = svc.UpdateUser(user_pb2.UpdateUserRequest(id=created.id, name="D2"), ctx())
    assert updated.name == "D2"


def test_create_and_delete():
    svc = UserService()
    created = svc.CreateUser(user_pb2.CreateUserRequest(name="E", email="e@x.com"), ctx())
    c = ctx()
    svc.DeleteUser(user_pb2.DeleteUserRequest(id=created.id), c)
    assert c.code is None
    got = svc.GetUser(user_pb2.UserRequest(id=created.id), ctx())
    assert got.id == ""
