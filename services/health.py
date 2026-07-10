import grpc
from concurrent import futures


class HealthService:
    def __init__(self, service_name: str):
        self._service_name = service_name
        self._status = "SERVING"

    def check(self) -> dict:
        return {
            "service": self._service_name,
            "status": self._status,
            "healthy": self._status == "SERVING",
        }

    def set_status(self, status: str) -> None:
        self._status = status


def create_grpc_server(max_workers: int = 10) -> grpc.Server:
    return grpc.server(futures.ThreadPoolExecutor(max_workers=max_workers))
