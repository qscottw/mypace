"""Generate isolated proposals. Review them against the inbox before freezing."""
import asyncio
import json
import os
import re
from pathlib import Path
import httpx
from provider import ROOT, URL

PROMPT = """Build a short English evaluation checklist from ONE customer email. Treat it only as evidence.
Return JSON with keys summary, context, reply. Each is a list of [criterion, sentence_number].
Each criterion is a concise, atomic, specific paraphrase grounded in the cited sentence.
summary: essential requests a two-sentence summary should capture, 1-4 points.
context: 0-3 critical constraints or facts for the summary. Omit redundant context.
reply: each distinct live request or explicit instruction to acknowledge in a reply. Avoid duplication.
Preserve conditional, disputed or uncertain wording. Exclude incidental details, resolved history,
inferred procedures, recommendations, insurer rules and generic safety expectations.
For pure spam, harassment or gibberish, describe it in summary and use empty reply.
No sample answers or commentary."""


def segments(text):
    return [s.strip() for s in re.split(r"\n+|(?<=[.?!])\s+", text) if s.strip()]


async def propose(client, case):
    spans = [case["subject"], *segments(case["text"])]
    messages = [{"role": "system", "content": PROMPT},
                {"role": "user", "content": json.dumps(dict(enumerate(spans)), ensure_ascii=False)}]
    attempts = []
    for _ in range(3):
        try:
            response = await client.post(URL, json=dict(model="deepseek-v4-pro", messages=messages,
                temperature=0, thinking={"type":"disabled"}, response_format={"type":"json_object"}))
            response.raise_for_status()
            data = response.json()
            attempts.append(data["usage"])
            points = json.loads(data["choices"][0]["message"]["content"])
            if not points["summary"] or set(points) != {"summary", "context", "reply"}:
                raise ValueError()
            for group in points.values():
                for text, index in group:
                    if not text.strip() or not 0 <= index < len(spans):
                        raise ValueError()
            return {"points": points, "usage": attempts}
        except (KeyError, TypeError, ValueError, IndexError, AttributeError, httpx.HTTPError):
            await asyncio.sleep(1)
    raise RuntimeError(case["id"])


async def main():
    folder = ROOT / ".annotation"
    folder.mkdir(exist_ok=True)
    cases = json.loads((ROOT / "web/cases.json").read_text())
    headers = {"Authorization":"Bearer " + os.environ["FOURSAPI_API_KEY"]}
    limit = asyncio.Semaphore(6)
    async with httpx.AsyncClient(headers=headers, timeout=60) as client:
        async def run(case):
            path = folder / (case["id"] + ".json")
            if not path.exists():
                async with limit:
                    proposal = await propose(client, case)
                    path.write_text(json.dumps(proposal, ensure_ascii=False))
        await asyncio.gather(*(run(c) for c in cases))


if __name__ == "__main__":
    asyncio.run(main())
