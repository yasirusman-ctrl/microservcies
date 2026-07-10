import sys
from pathlib import Path
import time
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.order_pb2 as order_pb2
import proto.order_pb2_grpc as order_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("order_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("order_service")


class OrderService(order_pb2_grpc.OrderServiceServicer):
    def CreateOrder(self, request, context):
        oid = db.next_id("orders")
        items = [
            {"product_id": i.product_id, "product_name": i.product_name,
             "quantity": i.quantity, "unit_price": i.unit_price}
            for i in request.items
        ]
        total = sum(i["quantity"] * i["unit_price"] for i in items)
        order = db.insert("orders", oid, {
            "user_id": request.user_id,
            "items": items,
            "total_amount": total,
            "status": "pending",
            "shipping_address": request.shipping_address,
        })
        logger.info(f"Created order {oid} for user {request.user_id}, total={total}")
        return self._to_reply(order)

    def GetOrder(self, request, context):
        order = db.get("orders", request.id)
        if not order:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Order {request.id} not found")
            return order_pb2.OrderReply()
        return self._to_reply(order)

    def ListOrders(self, request, context):
        all_items = db.query("orders", user_id=request.user_id) if request.user_id else \
            list(db._data.get("orders", {}).values())
        total = len(all_items)
        page = request.page or 1
        page_size = request.page_size or 20
        start = (page - 1) * page_size
        items = all_items[start:start + page_size]
        orders = [self._to_reply(o) for o in items]
        return order_pb2.ListOrdersReply(
            orders=orders, total=total, page=page, page_size=page_size,
        )

    def UpdateOrderStatus(self, request, context):
        order = db.update("orders", request.id, {"status": request.status})
        if not order:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Order {request.id} not found")
            return order_pb2.OrderReply()
        logger.info(f"Order {request.id} status -> {request.status}")
        return self._to_reply(order)

    def CancelOrder(self, request, context):
        order = db.get("orders", request.id)
        if not order:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Order {request.id} not found")
            return order_pb2.OrderReply()
        if order["status"] in ("shipped", "delivered"):
            context.set_code(grpc.StatusCode.FAILED_PRECONDITION)
            context.set_details(f"Cannot cancel order {request.id} in status {order['status']}")
            return order_pb2.OrderReply()
        order = db.update("orders", request.id, {"status": "cancelled"})
        return self._to_reply(order)

    def _to_reply(self, o: dict) -> order_pb2.OrderReply:
        items = [
            order_pb2.OrderItem(
                product_id=i.get("product_id", ""),
                product_name=i.get("product_name", ""),
                quantity=i.get("quantity", 0),
                unit_price=float(i.get("unit_price", 0)),
            )
            for i in o.get("items", [])
        ]
        return order_pb2.OrderReply(
            id=o["id"], user_id=o.get("user_id", ""),
            items=items, total_amount=float(o.get("total_amount", 0)),
            status=o.get("status", ""), shipping_address=o.get("shipping_address", ""),
            created_at=o.get("created_at", ""), updated_at=o.get("updated_at", ""),
        )


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    order_pb2_grpc.add_OrderServiceServicer_to_server(OrderService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Order service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
