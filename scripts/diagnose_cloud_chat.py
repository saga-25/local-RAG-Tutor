import os
import requests
from dotenv import load_dotenv

load_dotenv()
key = os.getenv("LLM_API_KEY", "your-key-here")
headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}

# Test Chat on NIM
print("Testing NIM Chat...")
url = "https://integrate.api.nvidia.com/v1/chat/completions"
payload = {"model": "meta/llama-3.1-8b-instruct", "messages": [{"role": "user", "content": "hi"}]}
try:
    response = requests.post(url, headers=headers, json=payload, timeout=10)
    print(f"  Result: {response.status_code}")
    print(f"  Body: {response.text[:200]}")
except Exception as e:
    print(f"  Failed: {e}")

# Test Chat on Ollama Cloud
print("Testing Ollama Cloud Chat...")
url = "https://ollama.com/v1/chat/completions"
payload = {"model": "deepseek-v3.1:671b", "messages": [{"role": "user", "content": "hi"}]}
try:
    response = requests.post(url, headers=headers, json=payload, timeout=10)
    print(f"  Result: {response.status_code}")
    print(f"  Body: {response.text[:200]}")
except Exception as e:
    print(f"  Failed: {e}")
