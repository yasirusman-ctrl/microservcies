import sys
from pathlib import Path
import time
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.notification_pb2 as notification_pb2
import proto.notification_pb2_grpc as notification_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("notification_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("notification_service")


class NotificationService(notification_pb2_grpc.NotificationServiceServicer):
    def SendEmail(self, request, context):
        nid = db.next_id("notifications")
        db.insert("notifications", nid, {
            "user_id": request.user_id,
            "type": "email",
            "channel": "email",
            "recipient": request.to,
            "subject": request.subject,
            "body": request.body,
            "read": False,
        })
        logger.info(f"Email sent to {request.to}: {request.subject}")
        return self._to_reply(db.get("notifications", nid))

    def SendSMS(self, request, context):
        nid = db.next_id("notifications")
        db.insert("notifications", nid, {
            "user_id": request.user_id,
            "type": "sms",
            "channel": "sms",
            "recipient": request.phone,
            "subject": "",
            "body": request.message,
            "read": False,
        })
        logger.info(f"SMS sent to {request.phone}")
        return self._to_reply(db.get("notifications", nid))

    def GetNotifications(self, request, context):
        items = db.query("notifications", user_id=request.user_id) if request.user_id else \
            list(db._data.get("notifications", {}).values())
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        total = len(items)
        page = request.page or 1
        page_size = request.page_size or 20
        start = (page - 1) * page_size
        notifications = [self._to_reply(n) for n in items[start:start + page_size]]
        return notification_pb2.ListNotificationsReply(
            notifications=notifications, total=total, page=page, page_size=page_size,
        )

    def MarkAsRead(self, request, context):
        db.update("notifications", request.id, {"read": True})
        return notification_pb2.Empty()

    def _to_reply(self, n: dict) -> notification_pb2.NotificationReply:
        return notification_pb2.NotificationReply(
            id=n["id"], user_id=n.get("user_id", ""),
            type=n.get("type", ""), channel=n.get("channel", ""),
            recipient=n.get("recipient", ""), subject=n.get("subject", ""),
            body=n.get("body", ""), read=bool(n.get("read", False)),
            created_at=n.get("created_at", ""),
        )


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    notification_pb2_grpc.add_NotificationServiceServicer_to_server(NotificationService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Notification service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
