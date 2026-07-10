import sys
from pathlib import Path
import time
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.inventory_pb2 as inventory_pb2
import proto.inventory_pb2_grpc as inventory_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("inventory_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("inventory_service")


class InventoryService(inventory_pb2_grpc.InventoryServiceServicer):
    def CheckStock(self, request, context):
        item = db.get("inventory", request.product_id)
        if not item:
            return inventory_pb2.StockReply(
                product_id=request.product_id, available=0, reserved=0, sufficient=False,
            )
        available = item["stock"] - item.get("reserved", 0)
        return inventory_pb2.StockReply(
            product_id=request.product_id,
            available=max(0, available),
            reserved=item.get("reserved", 0),
            sufficient=available >= 0,
        )

    def DeductStock(self, request, context):
        item = db.get("inventory", request.product_id)
        if not item:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Product {request.product_id} not found in inventory")
            return inventory_pb2.StockReply()
        available = item["stock"] - item.get("reserved", 0)
        if available < request.quantity:
            context.set_code(grpc.StatusCode.FAILED_PRECONDITION)
            context.set_details(f"Insufficient stock for {request.product_id}: {available} < {request.quantity}")
            return inventory_pb2.StockReply(
                product_id=request.product_id, available=max(0, available),
                reserved=item.get("reserved", 0), sufficient=False,
            )
        db.update("inventory", request.product_id, {
            "stock": item["stock"] - request.quantity,
        })
        db.insert("inventory_logs", db.next_id("inventory_logs"), {
            "product_id": request.product_id,
            "change_type": "deduct",
            "quantity": request.quantity,
            "reference_id": request.order_id,
        })
        logger.info(f"Deducted {request.quantity} from {request.product_id} for order {request.order_id}")
        return self.CheckStock(request, context)

    def Restock(self, request, context):
        item = db.get("inventory", request.product_id)
        if not item:
            db.insert("inventory", request.product_id, {
                "stock": request.quantity, "reserved": 0,
            })
        else:
            db.update("inventory", request.product_id, {
                "stock": item["stock"] + request.quantity,
            })
        db.insert("inventory_logs", db.next_id("inventory_logs"), {
            "product_id": request.product_id,
            "change_type": "restock",
            "quantity": request.quantity,
            "reference_id": "",
        })
        logger.info(f"Restocked {request.quantity} into {request.product_id}")
        return self.CheckStock(request, context)

    def GetInventoryLogs(self, request, context):
        all_logs = db.list_items("inventory_logs")[0]
        if request.product_id:
            all_logs = [l for l in all_logs if l.get("product_id") == request.product_id]
        total = len(all_logs)
        page = request.page or 1
        page_size = request.page_size or 20
        start = (page - 1) * page_size
        items = all_logs[start:start + page_size]
        logs = [
            inventory_pb2.InventoryLog(
                id=l["id"], product_id=l.get("product_id", ""),
                change_type=l.get("change_type", ""),
                quantity=l.get("quantity", 0),
                reference_id=l.get("reference_id", ""),
                created_at=l.get("created_at", ""),
            )
            for l in items
        ]
        return inventory_pb2.InventoryLogsReply(logs=logs, total=total)


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    inventory_pb2_grpc.add_InventoryServiceServicer_to_server(InventoryService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Inventory service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
