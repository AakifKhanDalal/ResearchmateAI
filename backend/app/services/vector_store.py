from pathlib import Path
from typing import List, Tuple
import faiss
import numpy as np
from app.core.config import settings


class UserVectorStore:
    """Per-user isolated FAISS IndexIDMap2(IndexFlatIP) for cosine similarity search."""

    def __init__(self, user_id: int, dimension: int = 384):
        self.user_id = user_id
        self.dimension = dimension
        self.user_dir: Path = settings.FAISS_DIR / f"user_{user_id}"
        self.user_dir.mkdir(parents=True, exist_ok=True)
        self.index_path = self.user_dir / "index.faiss"
        self.index = self._load_or_create()

    def _load_or_create(self):
        if self.index_path.exists():
            return faiss.read_index(str(self.index_path))
        base_index = faiss.IndexFlatIP(self.dimension)
        return faiss.IndexIDMap2(base_index)

    def save(self):
        faiss.write_index(self.index, str(self.index_path))

    def add_vectors(self, embeddings: np.ndarray, vector_ids: List[int]):
        if len(vector_ids) == 0:
            return
        ids_np = np.asarray(vector_ids, dtype="int64")
        vectors_np = np.asarray(embeddings, dtype="float32")
        self.index.add_with_ids(vectors_np, ids_np)
        self.save()

    def remove_vectors(self, vector_ids: List[int]):
        if not vector_ids or self.index.ntotal == 0:
            return
        ids_np = np.asarray(vector_ids, dtype="int64")
        self.index.remove_ids(ids_np)
        self.save()

    def search(self, query_embedding: np.ndarray, top_k: int = 5) -> List[Tuple[int, float]]:
        if self.index.ntotal == 0:
            return []
        k = min(top_k, self.index.ntotal)
        scores, ids = self.index.search(np.asarray(query_embedding, dtype="float32"), k)
        results: List[Tuple[int, float]] = []
        for vid, score in zip(ids[0], scores[0]):
            if vid != -1:
                results.append((int(vid), float(score)))
        return results