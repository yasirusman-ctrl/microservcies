from fastapi import FastAPI, HTTPException
import grpc
import sys
from pathlib import Path

from pydantic import BaseModel

app = FastAPI()

# Ensure repo root is on sys.path so generated `proto` modules import reliably
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import proto.user_pb2 as user_pb2
import proto.user_pb2_grpc as user_pb2_grpc

# Create a persistent channel and stub for simplicity in this scaffold
_channel = grpc.insecure_channel("localhost:50051")
_stub = user_pb2_grpc.UserServiceStub(_channel)


class UserOut(BaseModel):
    id: str
    name: str
    email: str


@app.get("/users/{user_id}", response_model=UserOut)
async def get_user(user_id: str):
    try:
        req = user_pb2.UserRequest(id=user_id)
        resp = _stub.GetUser(req)
        return UserOut(id=resp.id, name=resp.name, email=resp.email)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
