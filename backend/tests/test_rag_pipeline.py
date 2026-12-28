from app.services.document_parser import clean_text, chunk_pages
from app.services.rag_service import build_rag_prompts


def test_clean_text():
    raw = "Hello   world!\n\n\n\nSecond paragraph.\x00"
    assert clean_text(raw) == "Hello world!\n\nSecond paragraph."


def test_chunk_pages():
    pages = [{"page_number": 1, "text": "AI research " * 200}]
    chunks = chunk_pages(pages, chunk_size=300, chunk_overlap=50)
    assert len(chunks) > 1
    assert all(c["page_number"] == 1 for c in chunks)
    assert all(len(c["content"]) > 0 for c in chunks)


def test_build_rag_prompts():
    chunks = [
        {
            "filename": "report.pdf",
            "page_number": 2,
            "chunk_index": 0,
            "score": 0.87,
            "excerpt": "Customer retention rose by 18% after onboarding automation.",
        }
    ]
    sys_p, usr_p = build_rag_prompts("What improved retention?", chunks, "Concise Answer")
    assert "ONLY the provided document context" in sys_p
    assert "report.pdf" in usr_p
    assert "Page 2" in usr_p