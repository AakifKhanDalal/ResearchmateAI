import re
from pathlib import Path
from typing import List, Dict, Any
import fitz  # PyMuPDF
from docx import Document as DocxDocument
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.core.config import settings


def clean_text(text: str) -> str:
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_pages(file_path: Path, file_type: str) -> List[Dict[str, Any]]:
    pages: List[Dict[str, Any]] = []

    if file_type == "pdf":
        with fitz.open(str(file_path)) as doc:
            for idx, page in enumerate(doc, start=1):
                raw_text = page.get_text("text") or ""
                cleaned = clean_text(raw_text)
                if cleaned:
                    pages.append({"page_number": idx, "text": cleaned})

    elif file_type == "docx":
        doc = DocxDocument(str(file_path))
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text and p.text.strip()]
        # Approximate sections as pages (every ~12 paragraphs)
        block_size = 12
        for i in range(0, len(paragraphs), block_size):
            chunk_text = clean_text("\n".join(paragraphs[i : i + block_size]))
            if chunk_text:
                pages.append({"page_number": (i // block_size) + 1, "text": chunk_text})

    elif file_type == "txt":
        raw = file_path.read_text(encoding="utf-8", errors="ignore")
        cleaned = clean_text(raw)
        if cleaned:
            pages.append({"page_number": 1, "text": cleaned})
    else:
        raise ValueError(f"Unsupported file type: {file_type}")

    if not pages:
        raise ValueError("No readable text could be extracted from this document.")

    return pages


def chunk_pages(pages: List[Dict[str, Any]], chunk_size: int = None, chunk_overlap: int = None) -> List[Dict[str, Any]]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size or settings.CHUNK_SIZE,
        chunk_overlap=chunk_overlap or settings.CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks: List[Dict[str, Any]] = []
    chunk_index = 0

    for page in pages:
        splits = splitter.split_text(page["text"])
        for split in splits:
            cleaned = split.strip()
            if cleaned:
                chunks.append(
                    {
                        "chunk_index": chunk_index,
                        "page_number": page["page_number"],
                        "content": cleaned,
                    }
                )
                chunk_index += 1

    return chunks