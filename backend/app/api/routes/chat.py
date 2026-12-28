from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.conversation import Conversation, Message
from app.schemas.chat import AskRequest, AskResponse, MessageOut, ConversationCreate, ConversationOut
from app.services.rag_service import answer_question
from app.services.groq_service import groq_service

router = APIRouter(prefix="/api/chat", tags=["Chat & RAG"])


@router.post("/conversations", response_model=ConversationOut)
def create_conversation(
    payload: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = Conversation(user_id=current_user.id, title=payload.title or "New Research")
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageOut])
def get_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv.messages


@router.delete("/conversations/{conversation_id}")
def delete_chat_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"message": "Conversation deleted."}


@router.post("/ask", response_model=AskResponse)
def ask(
    payload: AskRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.conversation_id:
        conv = (
            db.query(Conversation)
            .filter(
                Conversation.id == payload.conversation_id,
                Conversation.user_id == current_user.id,
            )
            .first()
        )
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        title = groq_service.generate_title(payload.question)
        conv = Conversation(user_id=current_user.id, title=title)
        db.add(conv)
        db.commit()
        db.refresh(conv)

    user_msg = Message(
        conversation_id=conv.id,
        role="user",
        content=payload.question,
        response_style=payload.response_style,
    )
    db.add(user_msg)
    db.commit()

    rag_result = answer_question(
        db=db,
        user_id=current_user.id,
        question=payload.question,
        conversation_id=conv.id,
        document_ids=payload.document_ids,
        response_style=payload.response_style,
        temperature=payload.temperature,
        top_k=payload.top_k,
    )

    assistant_msg = Message(
        conversation_id=conv.id,
        role="assistant",
        content=rag_result["answer"],
        sources=rag_result["sources"],
        response_style=payload.response_style,
        response_time_ms=rag_result["response_time_ms"],
    )
    db.add(assistant_msg)
    db.commit()

    return {
        "conversation_id": conv.id,
        "conversation_title": conv.title,
        "answer": rag_result["answer"],
        "sources": rag_result["sources"],
        "follow_up_questions": rag_result["follow_up_questions"],
        "response_time_ms": rag_result["response_time_ms"],
    }