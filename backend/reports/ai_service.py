"""Optional AI-powered explanation service for individual analyzer findings."""

import json
import requests
from django.conf import settings

from .models import Finding


class AIExplanationUnavailableError(RuntimeError):
    """Raised when optional AI explanation is disabled or not configured."""


class AIExplanationFailedError(RuntimeError):
    """Raised when an external AI provider call fails."""


def is_ai_configured() -> bool:
    return bool(
        getattr(settings, "AI_EXPLANATION_ENABLED", False)
        and getattr(settings, "AI_API_KEY", "")
    )


def generate_finding_explanation(finding: Finding, language: str) -> dict:
    """
    Request a beginner-friendly explanation for a single analyzer finding.
    Never modifies original finding fields and sends ONLY the selected finding + snippet.
    """
    if not is_ai_configured():
        raise AIExplanationUnavailableError(
            "Optional AI explanation is not enabled. Configure AI_EXPLANATION_ENABLED=True and AI_API_KEY in .env."
        )

    prompt_payload = {
        "language": language,
        "tool": finding.analyzer_name,
        "rule_id": finding.rule_id,
        "severity": finding.severity,
        "category": finding.category,
        "title": finding.title,
        "line_number": finding.line_number,
        "analyzer_message": finding.message,
        "code_snippet": finding.code_snippet,
    }

    system_instruction = (
        "You are a secure code review tutor. Explain the provided static-analysis finding clearly in simple language. "
        "Return ONLY valid JSON with exact keys: "
        '"simple_explanation", "why_it_matters", "possible_impact", "recommended_correction", "safer_example". '
        "Do not claim the suggestion is guaranteed to fix every edge case."
    )
    user_prompt = f"Explain this static-analysis finding:\n{json.dumps(prompt_payload, indent=2)}"

    provider = getattr(settings, "AI_PROVIDER", "gemini")
    api_key = settings.AI_API_KEY
    model = getattr(settings, "AI_MODEL", "gemini-2.5-flash")

    try:
        if provider == "gemini":
            base_url = (
                settings.AI_API_BASE_URL
                or f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            )
            resp = requests.post(
                f"{base_url}?key={api_key}",
                json={
                    "system_instruction": {"parts": [{"text": system_instruction}]},
                    "contents": [{"parts": [{"text": user_prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
                },
                timeout=20,
            )
            resp.raise_for_status()
            data = resp.json()
            raw_text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
        else:
            # OpenAI-compatible chat completions API
            base_url = settings.AI_API_BASE_URL or "https://api.openai.com/v1/chat/completions"
            resp = requests.post(
                base_url,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_instruction},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                },
                timeout=20,
            )
            resp.raise_for_status()
            data = resp.json()
            raw_text = data.get("choices", [{}])[0].get("message", {}).get("content", "")

        cleaned = raw_text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`")
            if cleaned.lower().startswith("json"):
                cleaned = cleaned[4:].strip()

        parsed = json.loads(cleaned)
        return {
            "simple_explanation": str(parsed.get("simple_explanation", "")),
            "why_it_matters": str(parsed.get("why_it_matters", "")),
            "possible_impact": str(parsed.get("possible_impact", "")),
            "recommended_correction": str(parsed.get("recommended_correction", "")),
            "safer_example": str(parsed.get("safer_example", "")),
            "disclaimer": "AI-generated educational guidance. Original analyzer output remains the primary source of truth.",
        }
    except requests.RequestException as exc:
        raise AIExplanationFailedError(f"AI service request failed: {exc}") from exc
    except (ValueError, KeyError, IndexError) as exc:
        raise AIExplanationFailedError(f"Unable to parse AI explanation response: {exc}") from exc
