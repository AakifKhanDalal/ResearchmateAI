from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any


class EvaluationRunRequest(BaseModel):
    query: str
    expected_answer: Optional[str] = None
    relevant_doc_ids: Optional[List[int]] = None
    top_k: int = 5


class EvaluationResultOut(BaseModel):
    id: int
    query: str
    expected_answer: Optional[str] = None
    generated_answer: Optional[str] = None
    retrieval_metrics: Optional[Dict[str, Any]] = None
    answer_metrics: Optional[Dict[str, Any]] = None
    response_time_ms: Optional[float] = None
    evaluation_status: str
    created_at: datetime

    class Config:
        from_attributes = True