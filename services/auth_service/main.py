import hashlib
import sys
import time
from pathlib import Path
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.auth_pb2 as auth_pb2
import proto.auth_pb2_grpc as auth_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("auth_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("auth_service")


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token(user_id: str, email: str) -> tuple[str, str, int]:
    import jwt as pyjwt
    now = int(time.time())
    expiry = now + config.JWT_EXPIRY_SECONDS
    payload = {"sub": user_id, "email": email, "iat": now, "exp": expiry}
    token = pyjwt.encode(payload, config.JWT_SECRET, algorithm=config.JWT_ALGORITHM)
    refresh_payload = {"sub": user_id, "type": "refresh", "iat": now, "exp": now + 86400 * 7}
    refresh_token = pyjwt.encode(refresh_payload, config.JWT_SECRET, algorithm=config.JWT_ALGORITHM)
    return token, refresh_token, expiry


class AuthService(auth_pb2_grpc.AuthServiceServicer):
    def Register(self, request, context):
        existing = db.query("users", email=request.email)
        if existing:
            context.set_code(grpc.StatusCode.ALREADY_EXISTS)
            context.set_details("Email already registered")
            return auth_pb2.AuthReply()
        uid = db.next_id("users")
        db.insert("users", uid, {
            "name": request.name,
            "email": request.email,
            "password": _hash_password(request.password),
        })
        token, refresh_token, expiry = _generate_token(uid, request.email)
        logger.info(f"Registered user {uid}: {request.email}")
        return auth_pb2.AuthReply(
            user_id=uid, name=request.name, email=request.email,
            token=token, refresh_token=refresh_token, expires_at=expiry,
        )

    def Login(self, request, context):
        users = db.query("users", email=request.email)
        if not users:
            context.set_code(grpc.StatusCode.UNAUTHENTICATED)
            context.set_details("Invalid email or password")
            return auth_pb2.AuthReply()
        user = users[0]
        if user["password"] != _hash_password(request.password):
            context.set_code(grpc.StatusCode.UNAUTHENTICATED)
            context.set_details("Invalid email or password")
            return auth_pb2.AuthReply()
        token, refresh_token, expiry = _generate_token(user["id"], user["email"])
        logger.info(f"Login user {user['id']}")
        return auth_pb2.AuthReply(
            user_id=user["id"], name=user.get("name", ""), email=user["email"],
            token=token, refresh_token=refresh_token, expires_at=expiry,
        )

    def ValidateToken(self, request, context):
        import jwt as pyjwt
        try:
            payload = pyjwt.decode(request.token, config.JWT_SECRET,
                                   algorithms=[config.JWT_ALGORITHM])
            return auth_pb2.ValidateTokenReply(
                valid=True, user_id=payload["sub"], email=payload.get("email", ""),
            )
        except pyjwt.ExpiredSignatureError:
            return auth_pb2.ValidateTokenReply(valid=False)
        except pyjwt.InvalidTokenError:
            return auth_pb2.ValidateTokenReply(valid=False)

    def RefreshToken(self, request, context):
        import jwt as pyjwt
        try:
            payload = pyjwt.decode(request.refresh_token, config.JWT_SECRET,
                                   algorithms=[config.JWT_ALGORITHM])
            if payload.get("type") != "refresh":
                return auth_pb2.AuthReply()
            token, refresh_token, expiry = _generate_token(payload["sub"], payload.get("email", ""))
            return auth_pb2.AuthReply(
                user_id=payload["sub"], token=token,
                refresh_token=refresh_token, expires_at=expiry,
            )
        except (pyjwt.ExpiredSignatureError, pyjwt.InvalidTokenError):
            context.set_code(grpc.StatusCode.UNAUTHENTICATED)
            context.set_details("Invalid or expired refresh token")
            return auth_pb2.AuthReply()

    def Logout(self, request, context):
        logger.info(f"Logout user {request.user_id}")
        return auth_pb2.Empty()


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    auth_pb2_grpc.add_AuthServiceServicer_to_server(AuthService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Auth service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
