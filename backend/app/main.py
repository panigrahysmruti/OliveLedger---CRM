"""FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as crm_router

app = FastAPI(
    title="CRM Workflow Automation with AI",
    description="Mini AI-powered CRM assistant combining deterministic business rules with Gemini note analysis.",
    version="1.0.0",
)

# Allow local React + Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(crm_router)
