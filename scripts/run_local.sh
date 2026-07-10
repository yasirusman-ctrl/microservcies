#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(dirname "$0")/..
cd "$ROOT_DIR"

if [ ! -d .venv ]; then
    python3 -m venv .venv
fi
source .venv/bin/activate
pip install -r requirements.txt -q

echo "=== Generating protos ==="
bash scripts/gen_protos.sh

cleanup() {
    echo "Shutting down..."
    kill $USER_PID $PRODUCT_PID $ORDER_PID $AUTH_PID $INVENTORY_PID $PAYMENT_PID $NOTIFICATION_PID $REVIEW_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM

echo "=== Starting gRPC services ==="
declare -A SERVICES=(
    [user_service]=50051
    [product_service]=50052
    [order_service]=50053
    [auth_service]=50054
    [inventory_service]=50055
    [payment_service]=50056
    [notification_service]=50057
    [review_service]=50058
)

PIDS=()
for svc in "${!SERVICES[@]}"; do
    port=${SERVICES[$svc]}
    export GRPC_PORT=$port
    echo "  Starting $svc on port $port..."
    python -m services.$svc.main &
    PIDS+=($!)
done

sleep 2

echo "=== Starting gateway on :8000 ==="
uvicorn gateway.main:app --reload --host 0.0.0.0 --port 8000 &
GATEWAY_PID=$!
PIDS+=($GATEWAY_PID)

echo "=== All services started ==="
echo "  Gateway: http://localhost:8000"
echo "  Docs:    http://localhost:8000/docs"
echo "  Press Ctrl+C to stop all"

wait
