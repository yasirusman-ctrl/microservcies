"""
ADK agent example (Python)

This file shows two ways an ADK-based agent can call your microservice:
- If you install the ADK Python SDK, replace the `run()` function body with ADK agent logic.
- A runnable fallback uses `requests` to call the FastAPI gateway.

Usage:
1. Activate your venv: `source .venv/bin/activate`
2. Install ADK deps (optional): `pip install -r ../requirements-adk.txt`
3. Run: `python agent_example.py`
"""
import os
import json
import requests


def run_fallback_http(user_id: str):
    """Simple runnable demonstration: call the FastAPI gateway HTTP endpoint."""
    base = os.environ.get("GATEWAY_URL", "http://127.0.0.1:8000")
    url = f"{base}/users/{user_id}"
    resp = requests.get(url, timeout=5)
    resp.raise_for_status()
    data = resp.json()
    print(json.dumps(data, indent=2))


def run_adk_agent_simulation(user_id: str):
    """Pseudo-code showing how you'd hook into ADK Python SDK.

    Replace this with actual ADK usage once `adk-python` is installed.
    Example (pseudocode):

    from adk import Agent
    agent = Agent(name="user-query-agent")
    # add skills, tools, or prompts that call your gateway
    result = agent.run(f"Fetch user {user_id}")
    print(result)
    """
    print("ADK SDK not installed; falling back to HTTP call")
    run_fallback_http(user_id)


def main():
    user_id = os.environ.get("TEST_USER_ID", "123")
    try:
        # Try to import ADK SDK; if available, user can modify run_adk_agent_simulation
        import adk  # type: ignore
        run_adk_agent_simulation(user_id)
    except Exception:
        run_fallback_http(user_id)


if __name__ == "__main__":
    main()
