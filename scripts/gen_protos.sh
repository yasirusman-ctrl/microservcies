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

echo "Generated Python gRPC code in $OUT_DIR"
