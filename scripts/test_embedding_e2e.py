
import asyncio
import os
from dotenv import load_dotenv
from deeptutor.services.embedding import get_embedding_client, reset_embedding_client

async def test_embedding():
    load_dotenv()
    reset_embedding_client() # Ensure we pick up new .env
    
    print("Initializing embedding client...")
    client = get_embedding_client()
    
    print(f"Testing embedding with model: {client.config.model}")
    print(f"Endpoint: {client.config.effective_url}")
    
    try:
        response = await client.embed(["This is a connectivity test for the pipeline."])
        print("Successfully generated embedding!")
        print(f"Dimensions: {len(response[0])}")
        return True
    except Exception as e:
        print(f"Embedding test failed: {e}")
        return False

if __name__ == "__main__":
    success = asyncio.run(test_embedding())
    exit(0 if success else 1)
