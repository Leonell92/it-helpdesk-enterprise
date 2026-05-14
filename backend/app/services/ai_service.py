import httpx

from app.core.config import settings


async def get_ai_suggestions(title: str, description: str) -> dict:
    if not settings.groq_api_key:
        return {
            "category": "other",
            "priority": "medium",
            "summary": "AI key not configured; returning fallback suggestion.",
            "troubleshooting": [
                "Gather logs and screenshots from user.",
                "Validate if issue can be reproduced.",
                "Check related services or recent deployments.",
            ],
            "reply_draft": "Thanks for reporting this issue. We are investigating and will update you shortly.",
        }

    prompt = f"""You are an enterprise IT support assistant.
Ticket title: {title}
Ticket description: {description}
Return compact JSON with keys:
category, priority, summary, troubleshooting (array), reply_draft"""

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.groq_api_key}"},
            json={
                "model": settings.groq_model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2,
            },
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
    return {"raw": content}
