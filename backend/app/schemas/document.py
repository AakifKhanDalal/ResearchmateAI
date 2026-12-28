from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class DocumentOut(BaseModel):
    id: int
    filename: str
    file_type: str
    file_size: int
    processing_status: str
    error_message: Optional[str] = None
    total_pages: int
    total_chunks: int
    uploaded_at: datetime

    class Config:
        from_attributes = True


class DocumentStatusOut(BaseModel):
    id: int
    filename: str
    processing_status: str
    total_chunks: int
    error_message: Optional[str] = None