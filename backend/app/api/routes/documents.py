import uuid
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, DocumentChunk
from app.schemas.document import DocumentOut, DocumentStatusOut
from app.utils.file_validator import validate_file_and_compute_hash
from app.services.document_parser import extract_pages, chunk_pages
from app.services.embedding_service import embedding_service
from app.services.vector_store import UserVectorStore

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentOut)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    content = await file.read()
    file_type, file_hash = validate_file_and_compute_hash(file, content)

    duplicate = (
        db.query(Document)
        .filter(Document.user_id == current_user.id, Document.file_hash == file_hash)
        .first()
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f"Duplicate document already uploaded as '{duplicate.filename}'.",
        )

    safe_name = f"{uuid.uuid4().hex}_{Path(file.filename).name}"
    user_upload_dir = settings.UPLOAD_DIR / f"user_{current_user.id}"
    user_upload_dir.mkdir(parents=True, exist_ok=True)
    storage_path = user_upload_dir / safe_name
    storage_path.write_bytes(content)

    doc = Document(
        user_id=current_user.id,
        filename=Path(file.filename).name,
        file_hash=file_hash,
        file_type=file_type,
        file_size=len(content),
        storage_path=str(storage_path),
        processing_status="Processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    try:
        pages = extract_pages(storage_path, file_type)
        chunks_data = chunk_pages(pages)
        texts = [c["content"] for c in chunks_data]
        embeddings = embedding_service.embed_texts(texts)

        chunk_records = []
        for c in chunks_data:
            rec = DocumentChunk(
                document_id=doc.id,
                user_id=current_user.id,
                chunk_index=c["chunk_index"],
                content=c["content"],
                page_number=c["page_number"],
            )
            db.add(rec)
            chunk_records.append(rec)

        db.flush()  # Assign primary key IDs to use as FAISS vector_ids
        vector_ids = [rec.id for rec in chunk_records]
        for rec in chunk_records:
            rec.vector_id = rec.id

        store = UserVectorStore(user_id=current_user.id, dimension=embeddings.shape[1])
        store.add_vectors(embeddings, vector_ids)

        doc.total_pages = len(pages)
        doc.total_chunks = len(chunk_records)
        doc.processing_status = "Indexed"
        db.commit()
        db.refresh(doc)
    except Exception as exc:
        doc.processing_status = "Failed"
        doc.error_message = str(exc)
        db.commit()
        db.refresh(doc)
        raise HTTPException(status_code=500, detail=f"Document processing failed: {exc}")

    return doc


@router.get("", response_model=List[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.uploaded_at.desc())
        .all()
    )


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return doc


@router.get("/{document_id}/status", response_model=DocumentStatusOut)
def get_document_status(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return doc


@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    vector_ids = [
        c.vector_id
        for c in db.query(DocumentChunk.vector_id)
        .filter(DocumentChunk.document_id == doc.id, DocumentChunk.vector_id.isnot(None))
        .all()
    ]
    if vector_ids:
        store = UserVectorStore(user_id=current_user.id)
        store.remove_vectors(vector_ids)

    path = Path(doc.storage_path)
    if path.exists():
        path.unlink()

    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully."}