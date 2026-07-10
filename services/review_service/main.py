import sys
from pathlib import Path
import time
from concurrent import futures

import grpc

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import proto.review_pb2 as review_pb2
import proto.review_pb2_grpc as review_pb2_grpc
from services.config import config
from services.db import InMemoryDB
from services.logging_setup import setup_logging

logger = setup_logging("review_service", config.LOG_LEVEL, config.LOG_FORMAT)
db = InMemoryDB.get_instance("review_service")


class ReviewService(review_pb2_grpc.ReviewServiceServicer):
    def CreateReview(self, request, context):
        rid = db.next_id("reviews")
        review = db.insert("reviews", rid, {
            "product_id": request.product_id,
            "user_id": request.user_id,
            "user_name": request.user_id,
            "rating": max(1, min(5, request.rating)),
            "title": request.title,
            "body": request.body,
        })
        logger.info(f"Review {rid} for product {request.product_id}, rating={request.rating}")
        return self._to_reply(review)

    def GetReviews(self, request, context):
        items = db.query("reviews", product_id=request.product_id) if request.product_id else []
        total = len(items)
        avg_rating = round(sum(r["rating"] for r in items) / total, 2) if total else 0.0
        page = request.page or 1
        page_size = request.page_size or 20
        start = (page - 1) * page_size
        reviews = [self._to_reply(r) for r in items[start:start + page_size]]
        return review_pb2.ListReviewsReply(
            reviews=reviews, average_rating=avg_rating,
            total=total, page=page, page_size=page_size,
        )

    def DeleteReview(self, request, context):
        review = db.get("reviews", request.id)
        if not review:
            context.set_code(grpc.StatusCode.NOT_FOUND)
            context.set_details(f"Review {request.id} not found")
            return review_pb2.Empty()
        if review["user_id"] != request.user_id:
            context.set_code(grpc.StatusCode.PERMISSION_DENIED)
            context.set_details("Not authorized to delete this review")
            return review_pb2.Empty()
        db.delete("reviews", request.id)
        logger.info(f"Deleted review {request.id}")
        return review_pb2.Empty()

    def _to_reply(self, r: dict) -> review_pb2.ReviewReply:
        return review_pb2.ReviewReply(
            id=r["id"], product_id=r.get("product_id", ""),
            user_id=r.get("user_id", ""), user_name=r.get("user_name", ""),
            rating=r.get("rating", 5), title=r.get("title", ""),
            body=r.get("body", ""), created_at=r.get("created_at", ""),
        )


def serve() -> None:
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=config.GRPC_MAX_WORKERS))
    review_pb2_grpc.add_ReviewServiceServicer_to_server(ReviewService(), server)

    addr = f"{config.GRPC_HOST}:{config.GRPC_PORT}"
    server.add_insecure_port(addr)
    server.start()
    logger.info(f"Review service listening on {addr}")
    try:
        while True:
            time.sleep(86400)
    except KeyboardInterrupt:
        server.stop(0)


if __name__ == "__main__":
    serve()
