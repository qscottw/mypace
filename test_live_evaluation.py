"""Exercise the two HTTP boundaries and inspect exactly what each model receives."""
import json
import unittest
from unittest.mock import patch

import httpx

from app import app
from gateway import Gateway
from evaluate import PROMPT
from live_evaluation import SUMMARY_JUDGE
from provider import URL


class IsolationTest(unittest.IsolatedAsyncioTestCase):
    async def test_four_isolated_calls(self):
        email = dict(subject="Billing", text="Can my company pay?",
                     sender="sender@example.com", receiver="support@example.com")
        outputs = dict(summary="SUMMARY_ONLY", draft_reply="DRAFT_ONLY")
        messages = []

        async def provider(client, url, **kwargs):
            if url != URL:
                return await original(client, url, **kwargs)
            pair = kwargs["json"]["messages"]
            messages.append(pair)
            self.assertEqual([m["role"] for m in pair], ["system", "user"])
            system = pair[0]["content"]
            payload = json.loads(pair[1]["content"])
            if system in (PROMPT, SUMMARY_JUDGE):
                part = payload["task"]
                self.assertEqual(system, SUMMARY_JUDGE if part == "summary" else PROMPT)
                self.assertEqual(set(payload), {"task", "subject", "email", "checks", "candidate"})
                expected = outputs["summary" if part == "summary" else "draft_reply"]
                self.assertEqual(payload["candidate"], {"1": expected})
                expected_check = "The customer asks whether their company can pay" if part == "summary" else "reply request"
                self.assertEqual(payload["checks"][part + ".must_address.0"], expected_check)
                self.assertTrue(all(k.startswith(part + ".") for k in payload["checks"]))
                value = {k: [] if "must_not_include" in k else [1] for k in payload["checks"]}
            else:
                self.assertEqual(payload, {"0": email["subject"], "1": email["text"]})
                part = "summary" if "internal summary" in system else "reply"
                criterion = "Answer whether their company can pay" if part == "summary" else "reply request"
                value = dict(criteria=[dict(group="must_address", criterion=criterion, source=1)],
                             rules=[] if part == "summary" else ["verify"])
            return httpx.Response(200, request=httpx.Request("POST", URL), json={
                "usage": {"prompt_tokens": 12, "completion_tokens": 3, "total_tokens": 15},
                "choices": [{"message": {"content": json.dumps(value)}}]})

        original = httpx.AsyncClient.post
        config = Gateway(URL, "test", ("example",), ("example",))
        with patch.object(app.state, "gateway", config, create=True), patch.object(httpx.AsyncClient, "post", provider):
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as api:
                invalid = await api.post("/api/rubrics", json=email | outputs)
                self.assertEqual(invalid.status_code, 422)
                self.assertEqual(messages, [])
                first = await api.post("/api/rubrics", json=email)
                self.assertEqual(len(messages), 2)
                self.assertNotEqual(messages[0][0], messages[1][0])
                payload = dict(email=email, rubrics=first.json()["rubrics"], **outputs)
                second = await api.post("/api/evaluate", json=payload)
                self.assertEqual(second.status_code, 200)
                self.assertEqual(len(messages), 4)
                for response in (first, second):
                    self.assertEqual(response.json()["usage"]["total_tokens"], 30)
                for part in ("summary", "reply"):
                    self.assertEqual(second.json()["review"][part]["score"]["percent"], 100)
                payload["rubrics"]["reply"]["criteria"][0]["source"] = 999
                invalid = await api.post("/api/evaluate", json=payload)
                self.assertEqual(invalid.status_code, 422)
                self.assertEqual(len(messages), 4)
