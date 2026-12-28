from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import Base, engine
import app.models  # noqa: F401
from app.api.routes import auth, documents, chat, conversations, evaluation, dashboard

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ResearchMate AI API",
    description="Intelligent Document Research Assistant powered by RAG, FAISS, Hugging Face, and Groq",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(conversations.router)
app.include_router(evaluation.router)
app.include_router(dashboard.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "ResearchMate AI", "llm_provider": "Groq"}