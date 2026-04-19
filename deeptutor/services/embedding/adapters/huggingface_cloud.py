"""Hugging Face cloud embedding adapter.

Supports Hugging Face Inference API / Inference Providers feature-extraction
endpoints for embeddings.
"""

from __future__ import annotations

import logging
from typing import Any, Dict

import httpx

from .base import BaseEmbeddingAdapter, EmbeddingRequest, EmbeddingResponse

logger = logging.getLogger(__name__)


class HuggingFaceCloudEmbeddingAdapter(BaseEmbeddingAdapter):
    """Cloud embeddings via Hugging Face-hosted endpoints."""

    async def embed(self, request: EmbeddingRequest) -> EmbeddingResponse:
        if not self.base_url:
            raise ValueError("Hugging Face cloud embeddings require EMBEDDING_HOST")
        if not self.api_key:
            raise ValueError("Hugging Face cloud embeddings require EMBEDDING_API_KEY")
        model_name = request.model or self.model
        if not model_name:
            raise ValueError("Hugging Face cloud embeddings require EMBEDDING_MODEL")

        base = self.base_url.rstrip("/")
        if base.endswith("/pipeline/feature-extraction"):
            url = f"{base.rstrip('/')}/{model_name}"
        elif base.endswith("/hf-inference/models"):
            url = f"{base.rstrip('/')}/{model_name}/pipeline/feature-extraction"
        elif "/hf-inference/models/" in base:
            url = f"{base.rstrip('/')}/pipeline/feature-extraction"
        elif base == "https://router.huggingface.co" or base.endswith("router.huggingface.co"):
            url = f"{base}/hf-inference/models/{model_name}/pipeline/feature-extraction"
        else:
            url = f"{base.rstrip('/')}/hf-inference/models/{model_name}/pipeline/feature-extraction"

        payload = {
            "inputs": request.texts if len(request.texts) > 1 else request.texts[0],
            "normalize": bool(request.normalized),
            "truncate": request.truncate if request.truncate is not None else True,
        }
        if request.input_type:
            payload["prompt_name"] = request.input_type
        if request.dimensions:
            payload["dimensions"] = request.dimensions

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        headers.update({str(k): str(v) for k, v in self.extra_headers.items()})

        timeout = httpx.Timeout(
            connect=10.0,
            read=max(float(self.request_timeout), 60.0),
            write=10.0,
            pool=10.0,
        )
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(url, json=payload, headers=headers)
            if response.status_code >= 400:
                logger.error("Hugging Face cloud embedding error %s: %s", response.status_code, response.text)
            response.raise_for_status()
            data = response.json()

        if isinstance(data, list) and data and isinstance(data[0], (int, float)):
            vectors = [list(map(float, data))]
        elif isinstance(data, list) and data and isinstance(data[0], list):
            vectors = [list(map(float, item)) for item in data if isinstance(item, list)]
        elif isinstance(data, list) and data and isinstance(data[0], dict):
            vectors = [item["embedding"] for item in data if isinstance(item.get("embedding"), list)]
        else:
            raise ValueError("Hugging Face cloud embedding response did not contain embeddings")

        if not vectors:
            raise ValueError("Hugging Face cloud embedding response contained no vectors")

        actual_dims = len(vectors[0])
        return EmbeddingResponse(
            embeddings=vectors,
            model=model_name,
            dimensions=actual_dims,
            usage={},
        )

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "model": self.model,
            "dimensions": self.dimensions or 384,
            "local": False,
            "supports_variable_dimensions": False,
            "provider": "huggingface_cloud",
        }
