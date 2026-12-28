from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.evaluation import EvaluationResult
from app.schemas.evaluation import EvaluationRunRequest, EvaluationResultOut
from app.services.evaluation_service import run_single_evaluation

router = APIRouter(prefix="/api/evaluation", tags=["Evaluation"])


@router.post("/run", response_model=EvaluationResultOut)
def run_evaluation(
    payload: EvaluationRunRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    metrics = run_single_evaluation(
        db=db,
        user_id=current_user.id,
        query=payload.query,
        expected_answer=payload.expected_answer,
        relevant_doc_ids=payload.relevant_doc_ids,
        top_k=payload.top_k,
    )
    rec = EvaluationResult(
        user_id=current_user.id,
        query=payload.query,
        expected_answer=payload.expected_answer,
        generated_answer=metrics["generated_answer"],
        retrieval_metrics=metrics["retrieval_metrics"],
        answer_metrics=metrics["answer_metrics"],
        response_time_ms=metrics["response_time_ms"],
        evaluation_status="completed",
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


@router.get("/results", response_model=List[EvaluationResultOut])
def get_results(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(EvaluationResult)
        .filter(EvaluationResult.user_id == current_user.id)
        .order_by(EvaluationResult.created_at.desc())
        .all()
    )


@router.get("/metrics")
def get_aggregate_metrics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = db.query(EvaluationResult).filter(EvaluationResult.user_id == current_user.id).all()
    if not rows:
        return {
            "total_evaluated": 0,
            "avg_retrieval_relevance": None,
            "avg_response_time_ms": None,
            "avg_precision_at_k": None,
            "avg_faithfulness": None,
            "avg_answer_relevance": None,
        }

    def safe_avg(vals):
        filtered = [v for v in vals if v is not None]
        return round(sum(filtered) / len(filtered), 4) if filtered else None

    return {
        "total_evaluated": len(rows),
        "avg_retrieval_relevance": safe_avg(
            [(r.retrieval_metrics or {}).get("avg_similarity") for r in rows]
        ),
        "avg_response_time_ms": safe_avg([r.response_time_ms for r in rows]),
        "avg_precision_at_k": safe_avg(
            [(r.retrieval_metrics or {}).get("precision_at_k") for r in rows]
        ),
        "avg_faithfulness": safe_avg(
            [(r.answer_metrics or {}).get("faithfulness") for r in rows]
        ),
        "avg_answer_relevance": safe_avg(
            [(r.answer_metrics or {}).get("answer_relevance") for r in rows]
        ),
    }