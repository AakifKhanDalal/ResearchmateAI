from typing import List, Dict
from groq import Groq
from app.core.config import settings


class GroqService:
    def __init__(self):
        self.client = Groq(api_key=settings.GROQ_API_KEY) if settings.GROQ_API_KEY else None
        self.model = settings.GROQ_MODEL

    def generate_answer(
        self,
        system_prompt: str,
        user_prompt: str,
        history: List[Dict[str, str]] = None,
        temperature: float = 0.2,
    ) -> str:
        if not self.client:
            raise RuntimeError("GROQ_API_KEY is not configured in backend/.env")

        messages = [{"role": "system", "content": system_prompt}]
        if history:
            for item in history[-6:]:
                messages.append({"role": item["role"], "content": item["content"]})
        messages.append({"role": "user", "content": user_prompt})

        completion = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=temperature,
            max_tokens=1500,
        )
        return completion.choices[0].message.content or ""

    def generate_title(self, question: str) -> str:
        if not self.client:
            return question[:60]
        try:
            completion = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "Generate a concise 3-6 word title for this research question. Output only the title, no quotes.",
                    },
                    {"role": "user", "content": question},
                ],
                temperature=0.3,
                max_tokens=20,
            )
            title = (completion.choices[0].message.content or question[:60]).strip().strip('"')
            return title[:80]
        except Exception:
            return question[:60]


groq_service = GroqService()