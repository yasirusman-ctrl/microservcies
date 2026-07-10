import sys
from pathlib import Path
import time
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.payment_pb2 as payment_pb2
import proto.payment_pb2_grpc as payment_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("payment_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("payment_service")


class PaymentService(payment_pb2_grpc.PaymentServiceServicer):
    def ProcessPayment(self, request, context):
        pid = db.next_id("payments")
        pm = request.payment_method
        payment = db.insert("payments", pid, {
            "order_id": request.order_id,
            "user_id": request.user_id,
            "amount": request.amount,
            "currency": request.currency or "USD",
            "status": "completed",
            "refunded_amount": 0.0,
            "payment_method": {
                "type": pm.type,
                "last_four": pm.last_four,
                "cardholder_name": pm.cardholder_name,
                "expiry": pm.expiry,
            },
        })
        logger.info(f"Processed payment {pid} for order {request.order_id}, amount={request.amount}")
        return self._to_reply(payment)

    def GetPayment(self, request, context):
        payment = db.get("payments", request.id)
        if not payment:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Payment {request.id} not found")
            return payment_pb2.PaymentReply()
        return self._to_reply(payment)

    def RefundPayment(self, request, context):
        payment = db.get("payments", request.id)
        if not payment:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Payment {request.id} not found")
            return payment_pb2.PaymentReply()
        new_refunded = float(payment.get("refunded_amount", 0)) + request.amount
        status = "partially_refunded" if new_refunded < float(payment["amount"]) else "refunded"
        payment = db.update("payments", request.id, {
            "status": status,
            "refunded_amount": new_refunded,
        })
        logger.info(f"Refunded {request.amount} on payment {request.id}: {status}")
        return self._to_reply(payment)

    def ListPayments(self, request, context):
        items = db.query("payments", user_id=request.user_id) if request.user_id else \
            list(db._data.get("payments", {}).values())
        total = len(items)
        page = request.page or 1
        page_size = request.page_size or 20
        start = (page - 1) * page_size
        payments = [self._to_reply(p) for p in items[start:start + page_size]]
        return payment_pb2.ListPaymentsReply(payments=payments, total=total)

    def _to_reply(self, p: dict) -> payment_pb2.PaymentReply:
        pm = p.get("payment_method", {})
        return payment_pb2.PaymentReply(
            id=p["id"], order_id=p.get("order_id", ""),
            user_id=p.get("user_id", ""),
            amount=float(p.get("amount", 0)),
            refunded_amount=float(p.get("refunded_amount", 0)),
            currency=p.get("currency", "USD"),
            status=p.get("status", ""),
            payment_method=payment_pb2.PaymentMethod(
                type=pm.get("type", ""),
                last_four=pm.get("last_four", ""),
                cardholder_name=pm.get("cardholder_name", ""),
                expiry=pm.get("expiry", ""),
            ),
            created_at=p.get("created_at", ""),
            updated_at=p.get("updated_at", ""),
        )


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    payment_pb2_grpc.add_PaymentServiceServicer_to_server(PaymentService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Payment service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
