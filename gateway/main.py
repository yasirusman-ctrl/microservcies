from contextlib import asynccontextmanager
from typing import Optional

import grpc
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from pydantic import BaseModel

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import proto.user_pb2 as user_pb2
import proto.user_pb2_grpc as user_pb2_grpc
import proto.product_pb2 as product_pb2
import proto.product_pb2_grpc as product_pb2_grpc
import proto.order_pb2 as order_pb2
import proto.order_pb2_grpc as order_pb2_grpc
import proto.auth_pb2 as auth_pb2
import proto.auth_pb2_grpc as auth_pb2_grpc
import proto.inventory_pb2 as inventory_pb2
import proto.inventory_pb2_grpc as inventory_pb2_grpc
import proto.payment_pb2 as payment_pb2
import proto.payment_pb2_grpc as payment_pb2_grpc
import proto.notification_pb2 as notification_pb2
import proto.notification_pb2_grpc as notification_pb2_grpc
import proto.review_pb2 as review_pb2
import proto.review_pb2_grpc as review_pb2_grpc
from services.config import config

# ---------------------------------------------------------------------------
# gRPC channel / stub registry
# ---------------------------------------------------------------------------

class StubRegistry:
    def __init__(self):
        self._channels: dict[str, grpc.Channel] = {}
        self._stubs: dict[str, object] = {}

    def _channel(self, addr: str) -> grpc.Channel:
        if addr not in self._channels:
            self._channels[addr] = grpc.insecure_channel(addr)
        return self._channels[addr]

    @property
    def user(self) -> user_pb2_grpc.UserServiceStub:
        return user_pb2_grpc.UserServiceStub(self._channel(config.USER_SERVICE_ADDR))

    @property
    def product(self) -> product_pb2_grpc.ProductServiceStub:
        return product_pb2_grpc.ProductServiceStub(self._channel(config.PRODUCT_SERVICE_ADDR))

    @property
    def order(self) -> order_pb2_grpc.OrderServiceStub:
        return order_pb2_grpc.OrderServiceStub(self._channel(config.ORDER_SERVICE_ADDR))

    @property
    def auth(self) -> auth_pb2_grpc.AuthServiceStub:
        return auth_pb2_grpc.AuthServiceStub(self._channel(config.AUTH_SERVICE_ADDR))

    @property
    def inventory(self) -> inventory_pb2_grpc.InventoryServiceStub:
        return inventory_pb2_grpc.InventoryServiceStub(self._channel(config.INVENTORY_SERVICE_ADDR))

    @property
    def payment(self) -> payment_pb2_grpc.PaymentServiceStub:
        return payment_pb2_grpc.PaymentServiceStub(self._channel(config.PAYMENT_SERVICE_ADDR))

    @property
    def notification(self) -> notification_pb2_grpc.NotificationServiceStub:
        return notification_pb2_grpc.NotificationServiceStub(self._channel(config.NOTIFICATION_SERVICE_ADDR))

    @property
    def review(self) -> review_pb2_grpc.ReviewServiceStub:
        return review_pb2_grpc.ReviewServiceStub(self._channel(config.REVIEW_SERVICE_ADDR))


stubs = StubRegistry()

# ---------------------------------------------------------------------------
# lifespan
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    for addr, ch in stubs._channels.items():
        ch.close()

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Microservices Gateway",
    description="HTTP gateway for gRPC microservices (user, product, order, auth, inventory, payment, notification, review)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title="Microservices Gateway",
        version="1.0.0",
        description="HTTP gateway for gRPC microservices",
        routes=app.routes,
    )
    schema["servers"] = [{"url": "http://localhost:8000", "description": "Local"}]
    app.openapi_schema = schema
    return app.openapi_schema


app.openapi = custom_openapi

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class UserOut(BaseModel):
    id: str
    name: str
    email: str
    created_at: Optional[str] = ""
    updated_at: Optional[str] = ""

class UserCreate(BaseModel):
    name: str
    email: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None

class UsersOut(BaseModel):
    users: list[UserOut]
    total: int
    page: int
    page_size: int

class ProductOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = ""
    price: float
    stock: int = 0
    category: Optional[str] = ""
    created_at: Optional[str] = ""
    updated_at: Optional[str] = ""

class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    price: float
    stock: int = 0
    category: Optional[str] = ""

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    category: Optional[str] = None

class ProductsOut(BaseModel):
    products: list[ProductOut]
    total: int
    page: int
    page_size: int

class OrderItemOut(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float

class OrderOut(BaseModel):
    id: str
    user_id: str
    items: list[OrderItemOut]
    total_amount: float
    status: str
    shipping_address: Optional[str] = ""
    created_at: Optional[str] = ""
    updated_at: Optional[str] = ""

class OrderItemIn(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price: float

class OrderCreate(BaseModel):
    user_id: str
    items: list[OrderItemIn]
    shipping_address: Optional[str] = ""

class OrdersOut(BaseModel):
    orders: list[OrderOut]
    total: int
    page: int
    page_size: int

class AuthRegister(BaseModel):
    name: str
    email: str
    password: str

class AuthLogin(BaseModel):
    email: str
    password: str

class AuthOut(BaseModel):
    user_id: str
    name: str = ""
    email: str = ""
    token: str
    refresh_token: str
    expires_at: int

class RefreshRequest(BaseModel):
    refresh_token: str

class StockOut(BaseModel):
    product_id: str
    available: int
    reserved: int
    sufficient: bool

class InventoryLogOut(BaseModel):
    id: str
    product_id: str
    change_type: str
    quantity: int
    reference_id: str = ""
    created_at: str = ""

class InventoryLogsOut(BaseModel):
    logs: list[InventoryLogOut]
    total: int

class PaymentMethodIn(BaseModel):
    type: str
    last_four: str
    cardholder_name: str
    expiry: str

class PaymentMethodOut(BaseModel):
    type: str
    last_four: str
    cardholder_name: str
    expiry: str

class PaymentCreate(BaseModel):
    order_id: str
    user_id: str
    amount: float
    currency: str = "USD"
    payment_method: PaymentMethodIn

class PaymentOut(BaseModel):
    id: str
    order_id: str
    user_id: str
    amount: float
    refunded_amount: float = 0
    currency: str
    status: str
    payment_method: Optional[PaymentMethodOut] = None
    created_at: Optional[str] = ""
    updated_at: Optional[str] = ""

class PaymentsOut(BaseModel):
    payments: list[PaymentOut]
    total: int

class NotificationOut(BaseModel):
    id: str
    user_id: str
    type: str
    channel: str
    recipient: str
    subject: str = ""
    body: str = ""
    read: bool = False
    created_at: Optional[str] = ""

class NotificationsOut(BaseModel):
    notifications: list[NotificationOut]
    total: int
    page: int
    page_size: int

class EmailSend(BaseModel):
    to: str
    subject: str
    body: str
    user_id: str

class SMSSend(BaseModel):
    phone: str
    message: str
    user_id: str

class ReviewOut(BaseModel):
    id: str
    product_id: str
    user_id: str
    user_name: str = ""
    rating: int
    title: str = ""
    body: str = ""
    created_at: Optional[str] = ""

class ReviewCreate(BaseModel):
    product_id: str
    user_id: str
    rating: int
    title: Optional[str] = ""
    body: Optional[str] = ""

class ReviewsOut(BaseModel):
    reviews: list[ReviewOut]
    average_rating: float
    total: int
    page: int
    page_size: int

class ErrorOut(BaseModel):
    detail: str

class HealthOut(BaseModel):
    status: str
    services: dict[str, str]

# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _handle_grpc_error(e: grpc.RpcError) -> HTTPException:
    code = e.code() if hasattr(e, "code") else grpc.StatusCode.UNKNOWN
    status_map = {
        grpc.StatusCode.NOT_FOUND: 404,
        grpc.StatusCode.ALREADY_EXISTS: 409,
        grpc.StatusCode.UNAUTHENTICATED: 401,
        grpc.StatusCode.PERMISSION_DENIED: 403,
        grpc.StatusCode.FAILED_PRECONDITION: 400,
        grpc.StatusCode.INVALID_ARGUMENT: 400,
    }
    http_code = status_map.get(code, 500)
    detail = e.details() if hasattr(e, "details") else str(e)
    raise HTTPException(status_code=http_code, detail=detail)

# ========================= USER ROUTES =========================

@app.get("/api/v1/health", response_model=HealthOut, tags=["Health"])
async def health():
    services = {
        "gateway": "ok",
    }
    for name, addr in [
        ("user", config.USER_SERVICE_ADDR),
        ("product", config.PRODUCT_SERVICE_ADDR),
        ("order", config.ORDER_SERVICE_ADDR),
        ("auth", config.AUTH_SERVICE_ADDR),
        ("inventory", config.INVENTORY_SERVICE_ADDR),
        ("payment", config.PAYMENT_SERVICE_ADDR),
        ("notification", config.NOTIFICATION_SERVICE_ADDR),
        ("review", config.REVIEW_SERVICE_ADDR),
    ]:
        try:
            ch = grpc.insecure_channel(addr, options=(("grpc.timeout", 2000),))
            grpc.channel_ready_future(ch).result(timeout=2)
            services[name] = "ok"
        except Exception:
            services[name] = "unreachable"
        finally:
            ch.close()
    return HealthOut(status="ok", services=services)

@app.get("/api/v1/users", response_model=UsersOut, tags=["Users"])
async def list_users(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    try:
        resp = stubs.user.ListUsers(user_pb2.ListUsersRequest(page=page, page_size=page_size))
        return UsersOut(
            users=[UserOut(id=u.id, name=u.name, email=u.email, created_at=u.created_at, updated_at=u.updated_at) for u in resp.users],
            total=resp.total, page=resp.page, page_size=resp.page_size,
        )
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/users/{user_id}", response_model=UserOut, tags=["Users"])
async def get_user(user_id: str):
    try:
        resp = stubs.user.GetUser(user_pb2.UserRequest(id=user_id))
        return UserOut(id=resp.id, name=resp.name, email=resp.email, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/users", response_model=UserOut, status_code=201, tags=["Users"])
async def create_user(body: UserCreate):
    try:
        resp = stubs.user.CreateUser(user_pb2.CreateUserRequest(name=body.name, email=body.email))
        return UserOut(id=resp.id, name=resp.name, email=resp.email, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.put("/api/v1/users/{user_id}", response_model=UserOut, tags=["Users"])
async def update_user(user_id: str, body: UserUpdate):
    try:
        req = user_pb2.UpdateUserRequest(id=user_id, name=body.name or "", email=body.email or "")
        resp = stubs.user.UpdateUser(req)
        return UserOut(id=resp.id, name=resp.name, email=resp.email, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.delete("/api/v1/users/{user_id}", status_code=204, tags=["Users"])
async def delete_user(user_id: str):
    try:
        stubs.user.DeleteUser(user_pb2.DeleteUserRequest(id=user_id))
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= PRODUCT ROUTES =========================

@app.get("/api/v1/products", response_model=ProductsOut, tags=["Products"])
async def list_products(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), category: Optional[str] = None):
    try:
        resp = stubs.product.ListProducts(product_pb2.ListProductsRequest(page=page, page_size=page_size, category=category or ""))
        return ProductsOut(
            products=[ProductOut(id=p.id, name=p.name, description=p.description, price=p.price, stock=p.stock, category=p.category, created_at=p.created_at, updated_at=p.updated_at) for p in resp.products],
            total=resp.total, page=resp.page, page_size=resp.page_size,
        )
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/products/{product_id}", response_model=ProductOut, tags=["Products"])
async def get_product(product_id: str):
    try:
        resp = stubs.product.GetProduct(product_pb2.GetProductRequest(id=product_id))
        return ProductOut(id=resp.id, name=resp.name, description=resp.description, price=resp.price, stock=resp.stock, category=resp.category, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/products", response_model=ProductOut, status_code=201, tags=["Products"])
async def create_product(body: ProductCreate):
    try:
        req = product_pb2.CreateProductRequest(name=body.name, description=body.description or "", price=body.price, stock=body.stock, category=body.category or "")
        resp = stubs.product.CreateProduct(req)
        return ProductOut(id=resp.id, name=resp.name, description=resp.description, price=resp.price, stock=resp.stock, category=resp.category, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.put("/api/v1/products/{product_id}", response_model=ProductOut, tags=["Products"])
async def update_product(product_id: str, body: ProductUpdate):
    try:
        req = product_pb2.UpdateProductRequest(id=product_id)
        if body.name is not None: req.name = body.name
        if body.description is not None: req.description = body.description
        if body.price is not None: req.price = body.price
        if body.stock is not None: req.stock = body.stock
        if body.category is not None: req.category = body.category
        resp = stubs.product.UpdateProduct(req)
        return ProductOut(id=resp.id, name=resp.name, description=resp.description, price=resp.price, stock=resp.stock, category=resp.category, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.delete("/api/v1/products/{product_id}", status_code=204, tags=["Products"])
async def delete_product(product_id: str):
    try:
        stubs.product.DeleteProduct(product_pb2.DeleteProductRequest(id=product_id))
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= ORDER ROUTES =========================

@app.get("/api/v1/orders", response_model=OrdersOut, tags=["Orders"])
async def list_orders(user_id: Optional[str] = None, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    try:
        resp = stubs.order.ListOrders(order_pb2.ListOrdersRequest(user_id=user_id or "", page=page, page_size=page_size))
        return OrdersOut(
            orders=[OrderOut(id=o.id, user_id=o.user_id, items=[OrderItemOut(product_id=i.product_id, product_name=i.product_name, quantity=i.quantity, unit_price=i.unit_price) for i in o.items], total_amount=o.total_amount, status=o.status, shipping_address=o.shipping_address, created_at=o.created_at, updated_at=o.updated_at) for o in resp.orders],
            total=resp.total, page=resp.page, page_size=resp.page_size,
        )
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/orders/{order_id}", response_model=OrderOut, tags=["Orders"])
async def get_order(order_id: str):
    try:
        resp = stubs.order.GetOrder(order_pb2.GetOrderRequest(id=order_id))
        return OrderOut(id=resp.id, user_id=resp.user_id, items=[OrderItemOut(product_id=i.product_id, product_name=i.product_name, quantity=i.quantity, unit_price=i.unit_price) for i in resp.items], total_amount=resp.total_amount, status=resp.status, shipping_address=resp.shipping_address, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/orders", response_model=OrderOut, status_code=201, tags=["Orders"])
async def create_order(body: OrderCreate):
    try:
        items = [order_pb2.OrderItem(product_id=i.product_id, product_name=i.product_name, quantity=i.quantity, unit_price=i.unit_price) for i in body.items]
        resp = stubs.order.CreateOrder(order_pb2.CreateOrderRequest(user_id=body.user_id, items=items, shipping_address=body.shipping_address or ""))
        return OrderOut(id=resp.id, user_id=resp.user_id, items=[OrderItemOut(product_id=i.product_id, product_name=i.product_name, quantity=i.quantity, unit_price=i.unit_price) for i in resp.items], total_amount=resp.total_amount, status=resp.status, shipping_address=resp.shipping_address, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.put("/api/v1/orders/{order_id}/status", response_model=OrderOut, tags=["Orders"])
async def update_order_status(order_id: str, status: str = Query(..., description="New status")):
    try:
        resp = stubs.order.UpdateOrderStatus(order_pb2.UpdateOrderStatusRequest(id=order_id, status=status))
        return OrderOut(id=resp.id, user_id=resp.user_id, items=[OrderItemOut(product_id=i.product_id, product_name=i.product_name, quantity=i.quantity, unit_price=i.unit_price) for i in resp.items], total_amount=resp.total_amount, status=resp.status, shipping_address=resp.shipping_address, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/orders/{order_id}/cancel", response_model=OrderOut, tags=["Orders"])
async def cancel_order(order_id: str):
    try:
        resp = stubs.order.CancelOrder(order_pb2.CancelOrderRequest(id=order_id))
        return OrderOut(id=resp.id, user_id=resp.user_id, items=[OrderItemOut(product_id=i.product_id, product_name=i.product_name, quantity=i.quantity, unit_price=i.unit_price) for i in resp.items], total_amount=resp.total_amount, status=resp.status, shipping_address=resp.shipping_address, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= AUTH ROUTES =========================

@app.post("/api/v1/auth/register", response_model=AuthOut, status_code=201, tags=["Auth"])
async def register(body: AuthRegister):
    try:
        resp = stubs.auth.Register(auth_pb2.RegisterRequest(name=body.name, email=body.email, password=body.password))
        return AuthOut(user_id=resp.user_id, name=resp.name, email=resp.email, token=resp.token, refresh_token=resp.refresh_token, expires_at=resp.expires_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/auth/login", response_model=AuthOut, tags=["Auth"])
async def login(body: AuthLogin):
    try:
        resp = stubs.auth.Login(auth_pb2.LoginRequest(email=body.email, password=body.password))
        return AuthOut(user_id=resp.user_id, name=resp.name, email=resp.email, token=resp.token, refresh_token=resp.refresh_token, expires_at=resp.expires_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/auth/refresh", response_model=AuthOut, tags=["Auth"])
async def refresh_token(body: RefreshRequest):
    try:
        resp = stubs.auth.RefreshToken(auth_pb2.RefreshTokenRequest(refresh_token=body.refresh_token))
        return AuthOut(user_id=resp.user_id, name=resp.name, email=resp.email, token=resp.token, refresh_token=resp.refresh_token, expires_at=resp.expires_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/auth/validate", tags=["Auth"])
async def validate_token(token: str = Query(...)):
    try:
        resp = stubs.auth.ValidateToken(auth_pb2.ValidateTokenRequest(token=token))
        return {"valid": resp.valid, "user_id": resp.user_id, "email": resp.email}
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= INVENTORY ROUTES =========================

@app.get("/api/v1/inventory/{product_id}", response_model=StockOut, tags=["Inventory"])
async def check_stock(product_id: str):
    try:
        resp = stubs.inventory.CheckStock(inventory_pb2.CheckStockRequest(product_id=product_id))
        return StockOut(product_id=resp.product_id, available=resp.available, reserved=resp.reserved, sufficient=resp.sufficient)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/inventory/{product_id}/deduct", response_model=StockOut, tags=["Inventory"])
async def deduct_stock(product_id: str, quantity: int = Query(..., ge=1), order_id: str = Query("")):
    try:
        resp = stubs.inventory.DeductStock(inventory_pb2.DeductStockRequest(product_id=product_id, quantity=quantity, order_id=order_id))
        return StockOut(product_id=resp.product_id, available=resp.available, reserved=resp.reserved, sufficient=resp.sufficient)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/inventory/{product_id}/restock", response_model=StockOut, tags=["Inventory"])
async def restock(product_id: str, quantity: int = Query(..., ge=1)):
    try:
        resp = stubs.inventory.Restock(inventory_pb2.RestockRequest(product_id=product_id, quantity=quantity))
        return StockOut(product_id=resp.product_id, available=resp.available, reserved=resp.reserved, sufficient=resp.sufficient)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/inventory/{product_id}/logs", response_model=InventoryLogsOut, tags=["Inventory"])
async def get_inventory_logs(product_id: str, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    try:
        resp = stubs.inventory.GetInventoryLogs(inventory_pb2.GetInventoryLogsRequest(product_id=product_id, page=page, page_size=page_size))
        return InventoryLogsOut(logs=[InventoryLogOut(id=l.id, product_id=l.product_id, change_type=l.change_type, quantity=l.quantity, reference_id=l.reference_id, created_at=l.created_at) for l in resp.logs], total=resp.total)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= PAYMENT ROUTES =========================

@app.post("/api/v1/payments", response_model=PaymentOut, status_code=201, tags=["Payments"])
async def process_payment(body: PaymentCreate):
    try:
        pm = payment_pb2.PaymentMethod(type=body.payment_method.type, last_four=body.payment_method.last_four, cardholder_name=body.payment_method.cardholder_name, expiry=body.payment_method.expiry)
        resp = stubs.payment.ProcessPayment(payment_pb2.ProcessPaymentRequest(order_id=body.order_id, user_id=body.user_id, amount=body.amount, currency=body.currency, payment_method=pm))
        return PaymentOut(id=resp.id, order_id=resp.order_id, user_id=resp.user_id, amount=resp.amount, refunded_amount=resp.refunded_amount, currency=resp.currency, status=resp.status, payment_method=PaymentMethodOut(type=resp.payment_method.type, last_four=resp.payment_method.last_four, cardholder_name=resp.payment_method.cardholder_name, expiry=resp.payment_method.expiry) if resp.payment_method.type else None, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/payments/{payment_id}", response_model=PaymentOut, tags=["Payments"])
async def get_payment(payment_id: str):
    try:
        resp = stubs.payment.GetPayment(payment_pb2.GetPaymentRequest(id=payment_id))
        return PaymentOut(id=resp.id, order_id=resp.order_id, user_id=resp.user_id, amount=resp.amount, refunded_amount=resp.refunded_amount, currency=resp.currency, status=resp.status, payment_method=PaymentMethodOut(type=resp.payment_method.type, last_four=resp.payment_method.last_four, cardholder_name=resp.payment_method.cardholder_name, expiry=resp.payment_method.expiry) if resp.payment_method.type else None, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/payments/{payment_id}/refund", response_model=PaymentOut, tags=["Payments"])
async def refund_payment(payment_id: str, amount: float = Query(..., gt=0), reason: str = Query("")):
    try:
        resp = stubs.payment.RefundPayment(payment_pb2.RefundPaymentRequest(id=payment_id, amount=amount, reason=reason))
        return PaymentOut(id=resp.id, order_id=resp.order_id, user_id=resp.user_id, amount=resp.amount, refunded_amount=resp.refunded_amount, currency=resp.currency, status=resp.status, payment_method=PaymentMethodOut(type=resp.payment_method.type, last_four=resp.payment_method.last_four, cardholder_name=resp.payment_method.cardholder_name, expiry=resp.payment_method.expiry) if resp.payment_method.type else None, created_at=resp.created_at, updated_at=resp.updated_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/payments", response_model=PaymentsOut, tags=["Payments"])
async def list_payments(user_id: Optional[str] = None, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    try:
        resp = stubs.payment.ListPayments(payment_pb2.ListPaymentsRequest(user_id=user_id or "", page=page, page_size=page_size))
        return PaymentsOut(payments=[PaymentOut(id=p.id, order_id=p.order_id, user_id=p.user_id, amount=p.amount, refunded_amount=p.refunded_amount, currency=p.currency, status=p.status, payment_method=PaymentMethodOut(type=p.payment_method.type, last_four=p.payment_method.last_four, cardholder_name=p.payment_method.cardholder_name, expiry=p.payment_method.expiry) if p.payment_method.type else None, created_at=p.created_at, updated_at=p.updated_at) for p in resp.payments], total=resp.total)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= NOTIFICATION ROUTES =========================

@app.post("/api/v1/notifications/email", response_model=NotificationOut, status_code=201, tags=["Notifications"])
async def send_email(body: EmailSend):
    try:
        resp = stubs.notification.SendEmail(notification_pb2.SendEmailRequest(to=body.to, subject=body.subject, body=body.body, user_id=body.user_id))
        return NotificationOut(id=resp.id, user_id=resp.user_id, type=resp.type, channel=resp.channel, recipient=resp.recipient, subject=resp.subject, body=resp.body, read=resp.read, created_at=resp.created_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.post("/api/v1/notifications/sms", response_model=NotificationOut, status_code=201, tags=["Notifications"])
async def send_sms(body: SMSSend):
    try:
        resp = stubs.notification.SendSMS(notification_pb2.SendSMSRequest(phone=body.phone, message=body.message, user_id=body.user_id))
        return NotificationOut(id=resp.id, user_id=resp.user_id, type=resp.type, channel=resp.channel, recipient=resp.recipient, subject=resp.subject, body=resp.body, read=resp.read, created_at=resp.created_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/notifications", response_model=NotificationsOut, tags=["Notifications"])
async def get_notifications(user_id: str, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    try:
        resp = stubs.notification.GetNotifications(notification_pb2.GetNotificationsRequest(user_id=user_id, page=page, page_size=page_size))
        return NotificationsOut(notifications=[NotificationOut(id=n.id, user_id=n.user_id, type=n.type, channel=n.channel, recipient=n.recipient, subject=n.subject, body=n.body, read=n.read, created_at=n.created_at) for n in resp.notifications], total=resp.total, page=resp.page, page_size=resp.page_size)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.put("/api/v1/notifications/{notification_id}/read", status_code=204, tags=["Notifications"])
async def mark_notification_read(notification_id: str):
    try:
        stubs.notification.MarkAsRead(notification_pb2.MarkAsReadRequest(id=notification_id))
    except grpc.RpcError as e:
        _handle_grpc_error(e)

# ========================= REVIEW ROUTES =========================

@app.post("/api/v1/reviews", response_model=ReviewOut, status_code=201, tags=["Reviews"])
async def create_review(body: ReviewCreate):
    try:
        resp = stubs.review.CreateReview(review_pb2.CreateReviewRequest(product_id=body.product_id, user_id=body.user_id, rating=body.rating, title=body.title or "", body=body.body or ""))
        return ReviewOut(id=resp.id, product_id=resp.product_id, user_id=resp.user_id, user_name=resp.user_name, rating=resp.rating, title=resp.title, body=resp.body, created_at=resp.created_at)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.get("/api/v1/reviews", response_model=ReviewsOut, tags=["Reviews"])
async def get_reviews(product_id: str, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    try:
        resp = stubs.review.GetReviews(review_pb2.GetReviewsRequest(product_id=product_id, page=page, page_size=page_size))
        return ReviewsOut(reviews=[ReviewOut(id=r.id, product_id=r.product_id, user_id=r.user_id, user_name=r.user_name, rating=r.rating, title=r.title, body=r.body, created_at=r.created_at) for r in resp.reviews], average_rating=resp.average_rating, total=resp.total, page=resp.page, page_size=resp.page_size)
    except grpc.RpcError as e:
        _handle_grpc_error(e)

@app.delete("/api/v1/reviews/{review_id}", status_code=204, tags=["Reviews"])
async def delete_review(review_id: str, user_id: str = Query(...)):
    try:
        stubs.review.DeleteReview(review_pb2.DeleteReviewRequest(id=review_id, user_id=user_id))
    except grpc.RpcError as e:
        _handle_grpc_error(e)
