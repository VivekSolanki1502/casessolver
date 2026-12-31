import httpx
from typing import Optional, Dict, Any
from backend.app.config import settings
from backend.app.utils.logging_config import logger

class GeminiClient:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.model = settings.AI_MODEL or "gemini-1.5-pro"
        self.endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def is_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 10)

    async def generate_text(self, prompt: str, system_instruction: Optional[str] = None) -> str:
        if not self.is_configured():
            logger.info("Gemini API key not configured. Using deterministic Judicial Rule Engine fallback.")
            return ""

        headers = {"Content-Type": "application/json"}
        params = {"key": self.api_key}
        
        payload: Dict[str, Any] = {
            "contents": [{
                "parts": [{"text": prompt}]
            }],
            "generationConfig": {
                "temperature": 0.2, # Low temperature for judicial precision
                "topK": 40,
                "topP": 0.95,
                "maxOutputTokens": 4096
            }
        }
        if system_instruction:
            payload["systemInstruction"] = {
                "parts": [{"text": system_instruction}]
            }

        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(self.endpoint, params=params, json=payload, headers=headers)
                if response.status_code == 200:
                    data = response.json()
                    candidates = data.get("candidates", [])
                    if candidates and "content" in candidates[0]:
                        parts = candidates[0]["content"].get("parts", [])
                        if parts:
                            return parts[0].get("text", "")
                logger.warning(f"Gemini API returned status {response.status_code}: {response.text}")
                return ""
        except Exception as e:
            logger.error(f"Error calling Gemini API: {e}")
            return ""

gemini_client = GeminiClient()
