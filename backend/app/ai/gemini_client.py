import asyncio
import json
from dataclasses import dataclass
from typing import Optional, Dict, Any, Literal
import httpx
from backend.app.config import settings
from backend.app.utils.logging_config import logger

AIStatus = Literal[
    "success",
    "not_configured",
    "unavailable",
    "invalid_response",
    "request_failed",
]


@dataclass
class AIResponse:
    status: AIStatus
    text: str = ""
    parsed_json: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    model: str = ""
    http_status: Optional[int] = None


class GeminiClient:
    def __init__(self):
        self.api_key = (settings.GEMINI_API_KEY or "").strip()
        self.model = (settings.AI_MODEL or "gemini-2.5-flash").strip()
        self.timeout_seconds = float(getattr(settings, "AI_TIMEOUT_SECONDS", 30.0))
        self.max_retries = max(0, int(getattr(settings, "AI_MAX_RETRIES", 2)))
        self.last_status: AIStatus = "not_configured" if not self.is_configured() else "unavailable"
        self.last_error: Optional[str] = None

    @property
    def endpoint(self) -> str:
        return f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def is_configured(self) -> bool:
        key = (settings.GEMINI_API_KEY or "").strip()
        if not key or key.lower().startswith("replace-with") or key.lower().startswith("your-"):
            return False
        return len(key) >= 16

    def get_health_status(self) -> Dict[str, Any]:
        if not self.is_configured():
            return {
                "model": self.model,
                "configured": False,
                "status": "not_configured",
                "message": "GEMINI_API_KEY not configured; using source-grounded non-LLM fallback.",
            }
        return {
            "model": self.model,
            "configured": True,
            "status": self.last_status,
            "message": "GEMINI_API_KEY configured (live reachability verified on request).",
        }

    async def generate_structured_json(
        self,
        prompt: str,
        required_keys: Optional[list[str]] = None,
        system_instruction: Optional[str] = None,
    ) -> AIResponse:
        if not self.is_configured():
            self.last_status = "not_configured"
            self.last_error = "GEMINI_API_KEY is not configured."
            return AIResponse(
                status="not_configured",
                error=self.last_error,
                model=self.model,
            )

        api_key = (settings.GEMINI_API_KEY or "").strip()
        headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
        payload: Dict[str, Any] = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.1,
                "topK": 32,
                "topP": 0.9,
                "maxOutputTokens": 4096,
                "responseMimeType": "application/json",
            },
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        last_response: Optional[AIResponse] = None
        for attempt in range(self.max_retries + 1):
            try:
                async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                    resp = await client.post(self.endpoint, json=payload, headers=headers)

                if resp.status_code == 200:
                    try:
                        data = resp.json()
                        candidates = data.get("candidates") or []
                        parts = candidates[0]["content"]["parts"]
                        raw_text = parts[0].get("text", "")
                    except (ValueError, KeyError, IndexError, TypeError):
                        self.last_status = "invalid_response"
                        self.last_error = "Malformed Gemini API envelope."
                        return AIResponse(
                            status="invalid_response",
                            error=self.last_error,
                            model=self.model,
                            http_status=200,
                        )

                    clean = raw_text.strip()
                    if clean.startswith("```"):
                        clean = clean.removeprefix("```json").removeprefix("```").removesuffix("```").strip()

                    try:
                        parsed = json.loads(clean)
                    except json.JSONDecodeError:
                        self.last_status = "invalid_response"
                        self.last_error = "Gemini response was not valid JSON."
                        return AIResponse(
                            status="invalid_response",
                            text=raw_text,
                            error=self.last_error,
                            model=self.model,
                            http_status=200,
                        )

                    if not isinstance(parsed, dict):
                        self.last_status = "invalid_response"
                        self.last_error = "Gemini JSON root must be an object."
                        return AIResponse(
                            status="invalid_response",
                            error=self.last_error,
                            model=self.model,
                            http_status=200,
                        )

                    if required_keys:
                        missing = [k for k in required_keys if k not in parsed]
                        if missing:
                            self.last_status = "invalid_response"
                            self.last_error = f"Gemini JSON missing required keys: {', '.join(missing)}"
                            return AIResponse(
                                status="invalid_response",
                                error=self.last_error,
                                model=self.model,
                                http_status=200,
                            )

                    self.last_status = "success"
                    self.last_error = None
                    return AIResponse(
                        status="success",
                        text=raw_text,
                        parsed_json=parsed,
                        model=self.model,
                        http_status=200,
                    )

                # Rate limit or transient server error -> retry with bounded backoff
                if resp.status_code in {429, 500, 502, 503, 504} and attempt < self.max_retries:
                    await asyncio.sleep(0.5 * (2 ** attempt))
                    last_response = AIResponse(
                        status="unavailable",
                        error=f"Gemini API temporarily unavailable (HTTP {resp.status_code}).",
                        model=self.model,
                        http_status=resp.status_code,
                    )
                    continue

                status_label: AIStatus = "unavailable" if resp.status_code in {429, 502, 503, 504} else "request_failed"
                self.last_status = status_label
                self.last_error = f"Gemini API returned HTTP {resp.status_code}."
                logger.warning(f"Gemini request failed: status={resp.status_code}, model={self.model}")
                return AIResponse(
                    status=status_label,
                    error=self.last_error,
                    model=self.model,
                    http_status=resp.status_code,
                )

            except httpx.TimeoutException:
                if attempt < self.max_retries:
                    await asyncio.sleep(0.5 * (2 ** attempt))
                    continue
                self.last_status = "unavailable"
                self.last_error = "Gemini API request timed out."
                logger.warning("Gemini API request timed out.")
                return AIResponse(status="unavailable", error=self.last_error, model=self.model)
            except Exception as e:
                self.last_status = "request_failed"
                self.last_error = f"Gemini API error ({type(e).__name__})."
                logger.error(f"Gemini API error: {type(e).__name__}")
                return AIResponse(status="request_failed", error=self.last_error, model=self.model)

        return last_response or AIResponse(
            status="unavailable",
            error="Gemini API unavailable after retries.",
            model=self.model,
        )

    async def generate_text(self, prompt: str, system_instruction: Optional[str] = None) -> AIResponse:
        if not self.is_configured():
            self.last_status = "not_configured"
            self.last_error = "GEMINI_API_KEY is not configured."
            return AIResponse(status="not_configured", error=self.last_error, model=self.model)

        api_key = (settings.GEMINI_API_KEY or "").strip()
        headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
        payload: Dict[str, Any] = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.1, "maxOutputTokens": 2048},
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                resp = await client.post(self.endpoint, json=payload, headers=headers)
            if resp.status_code != 200:
                status_label: AIStatus = "unavailable" if resp.status_code in {429, 502, 503, 504} else "request_failed"
                self.last_status = status_label
                self.last_error = f"Gemini API returned HTTP {resp.status_code}."
                return AIResponse(status=status_label, error=self.last_error, model=self.model, http_status=resp.status_code)
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0].get("text", "")
            self.last_status = "success"
            return AIResponse(status="success", text=text, model=self.model, http_status=200)
        except Exception as e:
            self.last_status = "request_failed"
            self.last_error = f"Gemini API error ({type(e).__name__})."
            return AIResponse(status="request_failed", error=self.last_error, model=self.model)


gemini_client = GeminiClient()
