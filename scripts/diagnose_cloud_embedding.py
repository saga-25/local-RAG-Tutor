import os
import requests
import json
from dotenv import load_dotenv

load_dotenv()
key = os.getenv("EMBEDDING_API_KEY", "your-key-here")
headers = {
    "Authorization": f"Bearer {key}",
    "Content-Type": "application/json"
}

targets = [
    ("Ollama Cloud V1", "https://ollama.com/v1/embeddings", {"model": "nomic-embed-text", "input": "test"}),
    ("NVIDIA NIM", "https://integrate.api.nvidia.com/v1/embeddings", {"model": "nvidia/nv-embedqa-e5-v5", "input": "test"}),
    ("Hugging Face Router", "https://router.huggingface.co/v1/embeddings", {"model": "sentence-transformers/all-MiniLM-L6-v2", "input": "test"}),
]

for name, url, payload in targets:
    print(f"Testing {name}...")
    try:
        response = requests.post(url, headers=headers, json=payload, timeout=10)
        print(f"  {name} Result: {response.status_code}")
        if response.status_code == 200:
            print(f"  SUCCESS! {name} works.")
        else:
            print(f"  Error: {response.text[:200]}")
    except Exception as e:
        print(f"  Failed: {e}")

# Also test native Ollama API structure
print("Testing Ollama Native /api/embed...")
try:
    url = "https://ollama.com/api/embed"
    payload = {"model": "nomic-embed-text", "input": "test"}
    response = requests.post(url, headers=headers, json=payload, timeout=10)
    print(f"  Native Result: {response.status_code}")
    if response.status_code == 200:
        print("  SUCCESS! Native Ollama works.")
    else:
         print(f"  Error: {response.text[:200]}")
except Exception as e:
    print(f"  Failed: {e}")
