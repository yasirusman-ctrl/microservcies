FastAPI + gRPC microservices scaffold

This repository contains a minimal scaffold for building microservices with gRPC and a FastAPI HTTP gateway.

Getting started

1. Create a virtual environment and install dependencies:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

2. Generate Python gRPC stubs from the proto files:

```bash
./scripts/gen_protos.sh
```

3. Run the user gRPC service:

```bash
python services/user_service/main.py
```

4. Run the FastAPI gateway:

```bash
uvicorn gateway.main:app --reload --port 8000
```

Prototype endpoints

- HTTP: GET /users/{id} → gateway forwards to gRPC `GetUser`.

Next steps

- Implement business logic, add Dockerfiles, tests, and CI.

ADK integration

Quick start to experiment with the Agent Development Kit (ADK):

1. Install ADK extras into your venv (optional):

```bash
source .venv/bin/activate
pip install -r requirements-adk.txt
```

2. Run the example agent (falls back to a plain HTTP call if ADK SDK is not installed):

```bash
python adk/agent_example.py
```

3. Add ADK docs MCP server to your coding tool using the snippet in `adk/mcp_adk_docs_config.json`.

Notes

- The `adk/agent_example.py` file includes pseudocode for where to call the ADK Python SDK; replace the placeholder with real ADK agent code once `adk-python` is installed.
- For interactive agent development, install the Agents CLI (`uvx google-agents-cli`) and configure your editor to use the `adk.dev/llms.txt` MCP listing.
