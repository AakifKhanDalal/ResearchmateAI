from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Any


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1)
    conversation_id: Optional[int] = None
    document_ids: Optional[List[int]] = None
    response_style: str = "Detailed Explanation"
    temperature: float = Field(default=0.2, ge=0.0, le=1.0)
    top_k: int = Field(default=5, ge=1, le=15)


class SourceCitation(BaseModel):
    chunk_id: int
    document_id: int
    filename: str
    page_number: Optional[int] = None
    chunk_index: int
    score: float
    excerpt: str


class MessageOut(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    sources: Optional[List[Any]] = None
    response_style: Optional[str] = None
    response_time_ms: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AskResponse(BaseModel):
    conversation_id: int
    conversation_title: str
    answer: str
    sources: List[SourceCitation]
    follow_up_questions: List[str]
    response_time_ms: float


class ConversationCreate(BaseModel):
    title: Optional[str] = "New Research"


class ConversationRename(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)


class ConversationOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True