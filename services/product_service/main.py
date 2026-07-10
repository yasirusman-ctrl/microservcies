import sys
from pathlib import Path
import time
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.product_pb2 as product_pb2
import proto.product_pb2_grpc as product_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("product_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("product_service")


class ProductService(product_pb2_grpc.ProductServiceServicer):
    def GetProduct(self, request, context):
        product = db.get("products", request.id)
        if not product:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Product {request.id} not found")
            return product_pb2.ProductReply()
        return self._to_reply(product)

    def CreateProduct(self, request, context):
        pid = db.next_id("products")
        product = db.insert("products", pid, {
            "name": request.name,
            "description": request.description,
            "price": request.price,
            "stock": request.stock,
            "category": request.category,
        })
        logger.info(f"Created product {pid}: {request.name}")
        return self._to_reply(product)

    def UpdateProduct(self, request, context):
        updates = {}
        for field in ("name", "description", "category"):
            val = getattr(request, field, "")
            if val:
                updates[field] = val
        if request.price > 0:
            updates["price"] = request.price
        if request.stock >= 0:
            updates["stock"] = request.stock
        product = db.update("products", request.id, updates)
        if not product:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Product {request.id} not found")
            return product_pb2.ProductReply()
        return self._to_reply(product)

    def DeleteProduct(self, request, context):
        ok = db.delete("products", request.id)
        if not ok:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Product {request.id} not found")
        return product_pb2.Empty()

    def ListProducts(self, request, context):
        all_items, total = db.list_items("products", request.page or 1, request.page_size or 20)
        if request.category:
            all_items = [i for i in all_items if i.get("category") == request.category]
            total = len(all_items)
        products = [self._to_reply(p) for p in all_items]
        return product_pb2.ListProductsReply(
            products=products, total=total,
            page=request.page or 1, page_size=request.page_size or 20,
        )

    def _to_reply(self, p: dict) -> product_pb2.ProductReply:
        return product_pb2.ProductReply(
            id=p["id"], name=p.get("name", ""),
            description=p.get("description", ""),
            price=float(p.get("price", 0)),
            stock=int(p.get("stock", 0)),
            category=p.get("category", ""),
            created_at=p.get("created_at", ""),
            updated_at=p.get("updated_at", ""),
        )


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    product_pb2_grpc.add_ProductServiceServicer_to_server(ProductService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Product service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
