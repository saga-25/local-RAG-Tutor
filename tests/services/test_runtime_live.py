"""
Live runtime smoke tests for both LLM and embedding pipelines.

Run directly after configuring `.env`:

    python tests/services/test_runtime_live.py
    python tests/services/test_runtime_live.py --stream
"""

from __future__ import annotations

import argparse
import asyncio
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

BOLD = "\033[1m"
GREEN = "\033[32m"
RED = "\033[31m"
CYAN = "\033[36m"
DIM = "\033[2m"
RESET = "\033[0m"
CHECK = f"{GREEN}[OK]{RESET}"
CROSS = f"{RED}[ERR]{RESET}"


def _mask(secret: str | None, visible: int = 8) -> str:
    if not secret:
        return "(empty)"
    if len(secret) <= visible:
        return secret
    return secret[:visible] + "…"


async def run_test(*, test_stream: bool = False) -> bool:
    from deeptutor.services.embedding import get_embedding_client, get_embedding_config
    from deeptutor.services.llm import clear_llm_config_cache, complete, get_llm_config, stream

    clear_llm_config_cache()
    llm_cfg = get_llm_config()
    emb_cfg = get_embedding_config()

    print(f"\n{BOLD}{'=' * 60}{RESET}")
    print(f"  {BOLD}{CYAN}DeepTutor Runtime Smoke Test{RESET}")
    print(f"{BOLD}{'=' * 60}{RESET}")
    print(f"  LLM:      {llm_cfg.binding} | {llm_cfg.model} | {llm_cfg.base_url}")
    print(f"  Embed:    {emb_cfg.binding} | {emb_cfg.model} | {emb_cfg.effective_url}")
    print(f"  LLM Key:  {_mask(llm_cfg.api_key)}")
    print(f"  Emb Key:  {_mask(emb_cfg.api_key)}")
    print(f"{BOLD}{'-' * 60}{RESET}")

    ok = True

    print(f"\n  {BOLD}[1/3] LLM completion{RESET}", end=" ", flush=True)
    try:
        start = time.perf_counter()
        resp = await complete(
            prompt="Reply with exactly: LLM_OK",
            system_prompt="You are a test bot. Follow instructions exactly.",
            model=llm_cfg.model,
            api_key=llm_cfg.api_key or "sk-no-key-required",
            base_url=llm_cfg.base_url or "",
            binding=llm_cfg.binding,
            temperature=0.0,
            max_tokens=32,
            max_retries=1,
        )
        elapsed = time.perf_counter() - start
        print(f"{CHECK} {DIM}{elapsed:.2f}s{RESET}")
        print(f"  {DIM}Response: {resp.strip()[:160]}{RESET}")
    except Exception as exc:
        print(f"{CROSS}")
        print(f"  {RED}Error: {exc}{RESET}")
        ok = False

    if test_stream:
        print(f"\n  {BOLD}[2/3] LLM streaming{RESET}", end=" ", flush=True)
        try:
            chunks: list[str] = []
            start = time.perf_counter()
            async for chunk in stream(
                prompt="Count 1 to 3, one per line.",
                system_prompt="You are a test bot.",
                model=llm_cfg.model,
                api_key=llm_cfg.api_key or "sk-no-key-required",
                base_url=llm_cfg.base_url or "",
                binding=llm_cfg.binding,
                temperature=0.0,
                max_tokens=32,
                max_retries=1,
            ):
                chunks.append(chunk)
            elapsed = time.perf_counter() - start
            print(f"{CHECK} {DIM}{elapsed:.2f}s ({len(chunks)} chunks){RESET}")
            print(f"  {DIM}Response: {''.join(chunks).strip()[:160]}{RESET}")
        except Exception as exc:
            print(f"{CROSS}")
            print(f"  {RED}Error: {exc}{RESET}")
            ok = False

    print(f"\n  {BOLD}[3/3] Embedding{RESET}", end=" ", flush=True)
    try:
        start = time.perf_counter()
        client = get_embedding_client()
        vectors = await client.embed(["DeepTutor runtime smoke test"])
        elapsed = time.perf_counter() - start
        if not vectors or not vectors[0]:
            raise ValueError("Embedding service returned an empty vector")
        print(f"{CHECK} {DIM}{elapsed:.2f}s{RESET}")
        print(f"  {DIM}Vector dims: {len(vectors[0])}{RESET}")
    except Exception as exc:
        print(f"{CROSS}")
        print(f"  {RED}Error: {exc}{RESET}")
        ok = False

    print(f"\n{BOLD}{'=' * 60}{RESET}")
    print(f"  {'PASS' if ok else 'FAIL'}")
    print(f"{BOLD}{'=' * 60}{RESET}\n")
    return ok


def main() -> None:
    parser = argparse.ArgumentParser(description="Live LLM + embedding runtime smoke test")
    parser.add_argument("--stream", action="store_true", help="Also test streaming")
    args = parser.parse_args()
    ok = asyncio.run(run_test(test_stream=args.stream))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
