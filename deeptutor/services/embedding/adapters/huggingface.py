"""Hugging Face sentence-transformers embedding adapter."""

from __future__ import annotations

from functools import lru_cache
import logging
from typing import Any, Dict

from .base import BaseEmbeddingAdapter, EmbeddingRequest, EmbeddingResponse

logger = logging.getLogger(__name__)


@lru_cache(maxsize=16)
def _load_sentence_transformer(model_name: str):
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise ImportError(
            "Hugging Face embeddings require the 'sentence-transformers' package. "
            "Install it with: pip install sentence-transformers"
        ) from exc

    return SentenceTransformer(model_name)


class HuggingFaceEmbeddingAdapter(BaseEmbeddingAdapter):
    """Local Hugging Face embeddings via sentence-transformers."""

    MODELS_INFO = {
        "sentence-transformers/all-MiniLM-L6-v2": 384,
        "all-MiniLM-L6-v2": 384,
        "sentence-transformers/all-mpnet-base-v2": 768,
        "all-mpnet-base-v2": 768,
    }

    async def embed(self, request: EmbeddingRequest) -> EmbeddingResponse:
        model_name = request.model or self.model
        if not model_name:
            raise ValueError("Model is required for Hugging Face embeddings")

        model = _load_sentence_transformer(model_name)
        embeddings = model.encode(
            request.texts,
            convert_to_numpy=True,
            normalize_embeddings=bool(request.normalized),
            show_progress_bar=False,
        )

        vectors = embeddings.tolist() if hasattr(embeddings, "tolist") else list(embeddings)
        if not vectors:
            raise ValueError("Hugging Face embedding model returned no vectors")

        actual_dims = len(vectors[0]) if vectors else 0
        logger.info(
            "Successfully generated %s embeddings (model: %s, dimensions: %s)",
            len(vectors),
            model_name,
            actual_dims,
        )

        return EmbeddingResponse(
            embeddings=vectors,
            model=model_name,
            dimensions=actual_dims,
            usage={},
        )

    def get_model_info(self) -> Dict[str, Any]:
        model_name = self.model or ""
        return {
            "model": model_name,
            "dimensions": self.MODELS_INFO.get(model_name, self.dimensions or 384),
            "local": True,
            "supports_variable_dimensions": False,
            "provider": "huggingface",
        }
