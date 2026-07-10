# Make proto a package so generated modules import correctly
from . import user_pb2  # noqa: F401
from . import user_pb2_grpc  # noqa: F401
