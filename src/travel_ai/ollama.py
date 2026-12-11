"""HTTP adapter for Ollama's non-streaming generation API."""

import os

import requests


class GenerationUnavailable(Exception):
    """The provider could not return a usable response."""


class OllamaClient:
    def __init__(self):
        host = os.environ.get("OLLAMA_HOST", "http://localhost:11434").rstrip("/")
        self.url = f"{host}/api/generate"
        self.model = os.environ.get("OLLAMA_MODEL", "qwen")

    def generate(self, prompt: str) -> str:
        try:
            response = requests.post(
                self.url,
                json={"model": self.model, "prompt": prompt, "stream": False},
                timeout=(3, 30),
            )
            response.raise_for_status()
            payload = response.json()
        except (requests.RequestException, ValueError) as exc:
            raise GenerationUnavailable(type(exc).__name__) from exc

        result = payload.get("response") if isinstance(payload, dict) else None
        if not isinstance(result, str) or not result.strip():
            raise GenerationUnavailable("empty or invalid generation")
        return result.strip()
