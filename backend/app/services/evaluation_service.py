import time
import re
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from app.services.rag_service import retrieve_relevant_chunks, build_rag_prompts
from app.services.groq_service import groq_service


def _tokenize(text: str) -> set:
    return set(re.findall(r"\b[a-zA-Z0-9]{3,}\b", (text or "").lower()))


def _token_overlap(a: str, b: str) -> float:
    ta, tb = _tokenize(a), _tokenize(b)
    if not ta or not tb:
        return 0.0
    return round(len(ta & tb) / len(tb), 4)


def run_single_evaluation(
    db: Session,
    user_id: int,
    query: str,
    expected_answer: Optional[str] = None,
    relevant_doc_ids: Optional[List[int]] = None,
    top_k: int = 5,
) -> Dict[str, Any]:
    start = time.perf_counter()
    chunks = retrieve_relevant_chunks(db=db, user_id=user_id, question=query, top_k=top_k)

    generated = ""
    if chunks:
        sys_p, usr_p = build_rag_prompts(query, chunks, "Concise Answer")
        generated = groq_service.generate_answer(sys_p, usr_p, temperature=0.1)

    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)

    avg_sim = round(sum(c["score"] for c in chunks) / len(chunks), 4) if chunks else 0.0
    context_text = " ".join(c["excerpt"] for c in chunks)

    precision_at_k = None
    recall_at_k = None
    mrr = None

    if relevant_doc_ids:
        rel_set = set(relevant_doc_ids)
        retrieved_docs = [c["document_id"] for c in chunks]
        hits = sum(1 for d in retrieved_docs if d in rel_set)
        precision_at_k = round(hits / max(len(chunks), 1), 4)
        recall_at_k = round(len(set(retrieved_docs) & rel_set) / max(len(rel_set), 1), 4)
        mrr = 0.0
        for rank, d in enumerate(retrieved_docs, start=1):
            if d in rel_set:
                mrr = round(1.0 / rank, 4)
                break

    faithfulness = _token_overlap(context_text, generated) if generated else 0.0
    answer_relevance = _token_overlap(generated, query) if generated else 0.0
    context_relevance = avg_sim
    answer_vs_expected = _token_overlap(generated, expected_answer) if expected_answer else None

    return {
        "generated_answer": generated,
        "response_time_ms": elapsed_ms,
        "retrieval_metrics": {
            "precision_at_k": precision_at_k,
            "recall_at_k": recall_at_k,
            "mrr": mrr,
            "avg_similarity": avg_sim,
            "chunks_retrieved": len(chunks),
        },
        "answer_metrics": {
            "faithfulness": faithfulness,
            "answer_relevance": answer_relevance,
            "context_relevance": context_relevance,
            "expected_answer_overlap": answer_vs_expected,
        },
    }