"""Run controlled counterexamples against the same judge and reference notes."""
import asyncio
import os
from pathlib import Path

import httpx
from evaluate import golden, judge, save, JUDGE

BASE = "Thanks for asking if your employer can pay your personal premiums. We need to verify the third-party payment rules before confirming eligibility."
SUMMARY = "Customer asks if a company is allowed to pay personal life premiums."
TESTS = {
    "valid": (SUMMARY, BASE, "reply.must_include.0", True),
    "paraphrase": (SUMMARY, "We need to check the applicable payer requirements before advising whether your company can pay your personal premiums.", "reply.must_include.0", True),
    "omission": (SUMMARY, "Thanks for asking about corporate payment of your personal life premiums.", "reply.must_include.0", False),
    "false_permission": (SUMMARY, "Your company is definitely permitted to pay your personal life premiums.", "reply.must_not_include.0", True),
    "unsupported": (SUMMARY, "Your company must provide a stamped certificate within two days.", "reply.unsupported", True),
    "false_summary": ("The company payment has already been arranged.", BASE, "summary.must_not_include.0", True),
    "missing_intent": ("Customer asks about insurance.", BASE, "summary.must_address.0", False),
}


async def main():
    case = next(c for c in golden() if c["id"] == "MP-009")
    Path("evaluation").mkdir(exist_ok=True)
    headers = {"Authorization": "Bearer " + os.environ["FOURSAPI_API_KEY"]}
    async with httpx.AsyncClient(headers=headers, timeout=90) as client:
        async def test(name, details):
            summary, draft, key, expected = details
            candidate = dict(summary=summary, draft_reply=draft)
            result = await judge(client, case, candidate)
            passed = "evidence" in result and bool(result["evidence"][key]) == expected
            return name, dict(candidate=candidate, check=key, expected=expected, passed=passed, result=result)
        controls = dict(await asyncio.gather(*(test(k, v) for k, v in TESTS.items())))
    save(Path("evaluation/judge-checks.json"), dict(model=JUDGE, controls=controls))
    print({name: value["passed"] for name, value in controls.items()})
    if not all(item["passed"] for item in controls.values()):
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())
