import os


class Config:
    SERVICE_NAME: str = os.getenv("SERVICE_NAME", "microservice")
    GRPC_PORT: int = int(os.getenv("GRPC_PORT", "50051"))
    GRPC_HOST: str = os.getenv("GRPC_HOST", "0.0.0.0")
    GRPC_MAX_WORKERS: int = int(os.getenv("GRPC_MAX_WORKERS", "10"))
    GRPC_TIMEOUT: int = int(os.getenv("GRPC_TIMEOUT", "10"))

    DB_PATH: str = os.getenv("DB_PATH", "/tmp/data")
    DB_TYPE: str = os.getenv("DB_TYPE", "sqlite")

    JWT_SECRET: str = os.getenv("JWT_SECRET", "change-me-in-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRY_SECONDS: int = int(os.getenv("JWT_EXPIRY_SECONDS", "3600"))

    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    LOG_FORMAT: str = os.getenv("LOG_FORMAT", "json")

    TRACING_ENABLED: bool = os.getenv("TRACING_ENABLED", "false").lower() == "true"
    METRICS_ENABLED: bool = os.getenv("METRICS_ENABLED", "false").lower() == "true"

    GATEWAY_HOST: str = os.getenv("GATEWAY_HOST", "0.0.0.0")
    GATEWAY_PORT: int = int(os.getenv("GATEWAY_PORT", "8000"))

    USER_SERVICE_ADDR: str = os.getenv("USER_SERVICE_ADDR", "localhost:50051")
    PRODUCT_SERVICE_ADDR: str = os.getenv("PRODUCT_SERVICE_ADDR", "localhost:50052")
    ORDER_SERVICE_ADDR: str = os.getenv("ORDER_SERVICE_ADDR", "localhost:50053")
    AUTH_SERVICE_ADDR: str = os.getenv("AUTH_SERVICE_ADDR", "localhost:50054")
    INVENTORY_SERVICE_ADDR: str = os.getenv("INVENTORY_SERVICE_ADDR", "localhost:50055")
    PAYMENT_SERVICE_ADDR: str = os.getenv("PAYMENT_SERVICE_ADDR", "localhost:50056")
    NOTIFICATION_SERVICE_ADDR: str = os.getenv("NOTIFICATION_SERVICE_ADDR", "localhost:50057")
    REVIEW_SERVICE_ADDR: str = os.getenv("REVIEW_SERVICE_ADDR", "localhost:50058")

    SERVICE_PORT_MAP = {
        "user": 50051,
        "product": 50052,
        "order": 50053,
        "auth": 50054,
        "inventory": 50055,
        "payment": 50056,
        "notification": 50057,
        "review": 50058,
    }


config = Config()
