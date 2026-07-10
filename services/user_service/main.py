import time
from concurrent import futures
from pathlib import Path
import sys

import grpc

# Ensure repo root is importable so generated `proto` package imports work
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.user_pb2 as user_pb2
import proto.user_pb2_grpc as user_pb2_grpc


class UserService(user_pb2_grpc.UserServiceServicer):
    # Implement the RPC methods defined in proto/user.proto
    def GetUser(self, request, context):
        # Example static response for scaffolding
        return user_pb2.UserReply(id=request.id, name="John Doe", email="john@example.com")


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
