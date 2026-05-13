import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from config import AGENT_PORT
from graph import agent, AgentState

app = FastAPI(title="AI Saathi Agent Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AgentRequest(BaseModel):
    user_input: str
    page_text: str = ""
    page_url: str = ""
    page_title: str = ""
    conversation_history: list[dict] = []


class ConfirmRequest(BaseModel):
    action: dict


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-saathi-agent"}


@app.post("/api/agent")
async def run_agent(request: AgentRequest):
    initial_state: AgentState = {
        "user_input": request.user_input,
        "page_text": request.page_text,
        "page_url": request.page_url,
        "page_title": request.page_title,
        "language": "hi",
        "intent": "general",
        "confidence": 0.0,
        "response_text": "",
        "tts_text": "",
        "actions": [],
        "guardrails": [],
        "conversation_history": request.conversation_history,
        "extracted_query": "",
    }

    result = agent.invoke(initial_state)

    return {
        "response_text": result.get("response_text", ""),
        "tts_text": result.get("tts_text", ""),
        "actions": result.get("actions", []),
        "guardrails": result.get("guardrails", []),
        "intent": result.get("intent", "general"),
        "language": result.get("language", "hi"),
    }


@app.post("/api/execute-confirmed")
async def execute_confirmed(request: ConfirmRequest):
    """Execute a guardrail-protected action after user confirmation."""
    action = request.action
    action_type = action.get("action", "")

    if action_type == "confirm_fill":
        return {
            "status": "executed",
            "action": {
                "action": "fill_field",
                "selector": action.get("selector", ""),
                "value": action.get("value", ""),
            }
        }
    elif action_type == "confirm_click":
        return {
            "status": "executed",
            "action": {
                "action": "click",
                "selector": action.get("selector", ""),
            }
        }
    return {"status": "unknown_action"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=AGENT_PORT)
