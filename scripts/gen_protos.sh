#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(dirname "$0")/..
cd "$ROOT_DIR"

PROTO_DIR=./proto
OUT_DIR=./proto

PROTO_FILES=$(find "$PROTO_DIR" -name '*.proto' | sort)

for proto in $PROTO_FILES; do
    echo "Generating stubs for $(basename "$proto")"
    python -m grpc_tools.protoc \
        -I"$PROTO_DIR" \
        --python_out="$OUT_DIR" \
        --grpc_python_out="$OUT_DIR" \
        "$proto"
done

# Fix _pb2_grpc.py to use relative imports (required when proto/ is a package)
for f in "$OUT_DIR"/*_pb2_grpc.py; do
    sed -i 's/^import \([a-z_]*_pb2\) as/from . import \1 as/' "$f"
done

echo "Generated Python gRPC code in $OUT_DIR"
