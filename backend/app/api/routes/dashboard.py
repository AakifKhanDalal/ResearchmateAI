from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, DocumentChunk
from app.models.conversation import Conversation, Message

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/statistics")
def get_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_documents = db.query(Document).filter(Document.user_id == current_user.id).count()
    indexed_documents = (
        db.query(Document)
        .filter(Document.user_id == current_user.id, Document.processing_status == "Indexed")
        .count()
    )
    total_chunks = db.query(DocumentChunk).filter(DocumentChunk.user_id == current_user.id).count()
    total_conversations = (
        db.query(Conversation).filter(Conversation.user_id == current_user.id).count()
    )
    total_questions = (
        db.query(Message)
        .join(Conversation, Message.conversation_id == Conversation.id)
        .filter(Conversation.user_id == current_user.id, Message.role == "user")
        .count()
    )
    recent_conversations = (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .limit(5)
        .all()
    )
    recent_documents = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.uploaded_at.desc())
        .limit(5)
        .all()
    )
    return {
        "total_documents": total_documents,
        "indexed_documents": indexed_documents,
        "total_chunks": total_chunks,
        "total_conversations": total_conversations,
        "total_questions": total_questions,
        "recent_conversations": [
            {"id": c.id, "title": c.title, "updated_at": c.updated_at} for c in recent_conversations
        ],
        "recent_documents": [
            {
                "id": d.id,
                "filename": d.filename,
                "file_type": d.file_type,
                "processing_status": d.processing_status,
                "total_chunks": d.total_chunks,
                "uploaded_at": d.uploaded_at,
            }
            for d in recent_documents
        ],
    }   