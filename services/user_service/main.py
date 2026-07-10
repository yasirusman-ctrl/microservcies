import uuid
import time
from datetime import datetime, timezone
from concurrent import futures
from pathlib import Path
import sys
import threading

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.user_pb2 as user_pb2
import proto.user_pb2_grpc as user_pb2_grpc


class InMemoryUserStore:
    def __init__(self):
        self._lock = threading.Lock()
        self._users: dict[str, dict] = {}

    def create(self, name: str, email: str, password: str) -> dict:
        with self._lock:
            user_id = str(uuid.uuid4())
            now = datetime.now(timezone.utc).isoformat()
            user = {
                "id": user_id,
                "name": name,
                "email": email,
                "password": password,
                "created_at": now,
                "updated_at": now,
            }
            self._users[user_id] = user
            return user

    def get(self, user_id: str) -> dict | None:
        with self._lock:
            return self._users.get(user_id)

    def update(self, user_id: str, name: str | None, email: str | None) -> dict | None:
        with self._lock:
            user = self._users.get(user_id)
            if user is None:
                return None
            if name is not None:
                user["name"] = name
            if email is not None:
                user["email"] = email
            user["updated_at"] = datetime.now(timezone.utc).isoformat()
            return user

    def delete(self, user_id: str) -> bool:
        with self._lock:
            if user_id in self._users:
                del self._users[user_id]
                return True
            return False

    def list(self, page: int, page_size: int) -> tuple[list[dict], int]:
        with self._lock:
            all_users = list(self._users.values())
            total = len(all_users)
            start = (page - 1) * page_size
            end = start + page_size
            users_slice = all_users[start:end]
            return users_slice, total


store = InMemoryUserStore()


class UserService(user_pb2_grpc.UserServiceServicer):
    def GetUser(self, request, context):
        user = store.get(request.id)
        if user is None:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"User {request.id} not found")
            return user_pb2.UserReply()
        return user_pb2.UserReply(
            id=user["id"], name=user["name"], email=user["email"],
            created_at=user["created_at"], updated_at=user["updated_at"],
        )

    def CreateUser(self, request, context):
        if not request.name or not request.email:
            context.set_code(grpc.StatusCode.INVALID_ARGUMENT)
            context.set_details("name and email are required")
            return user_pb2.UserReply()
        user = store.create(request.name, request.email, request.password)
        return user_pb2.UserReply(
            id=user["id"], name=user["name"], email=user["email"],
            created_at=user["created_at"], updated_at=user["updated_at"],
        )

    def UpdateUser(self, request, context):
        user = store.update(request.id, request.name or None, request.email or None)
        if user is None:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"User {request.id} not found")
            return user_pb2.UserReply()
        return user_pb2.UserReply(
            id=user["id"], name=user["name"], email=user["email"],
            created_at=user["created_at"], updated_at=user["updated_at"],
        )

    def DeleteUser(self, request, context):
        deleted = store.delete(request.id)
        if not deleted:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"User {request.id} not found")
        return user_pb2.Empty()

    def ListUsers(self, request, context):
        page = request.page if request.page > 0 else 1
        page_size = request.page_size if request.page_size > 0 else 10
        users_slice, total = store.list(page, page_size)
        users_pb = [
            user_pb2.UserReply(
                id=u["id"], name=u["name"], email=u["email"],
                created_at=u["created_at"], updated_at=u["updated_at"],
            )
            for u in users_slice
        ]
        return user_pb2.ListUsersReply(
            users=users_pb, total=total, page=page, page_size=page_size,
        )


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=10))
    user_pb2_grpc.add_UserServiceServicer_to_server(UserService(), server)

    listen_addr = "0.0.0.0:50051"
    server.add_insecure_port(listen_addr)
    server.start()
    print(f"gRPC user service listening on {listen_addr}")
    try:
        while True:
            time.sleep(60)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
