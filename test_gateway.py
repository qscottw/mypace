"""Offline startup and provider capability checks without external requests."""
import io
import json
import unittest
from unittest.mock import patch

import httpx

from app import app
from gateway import Gateway, configure, discover


class GatewayTest(unittest.IsolatedAsyncioTestCase):
    async def test_blank_inputs_stay_offline(self):
        for answers in ("\n", "https://example.com/v1\n\n"):
            with patch("sys.stdin", io.StringIO(answers)), patch("gateway.discover") as probe:
                self.assertIsNone(await configure())
                probe.assert_not_called()
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://demo") as client:
            self.assertEqual((await client.get("/api/models")).json(), dict(models=[], classifiers=[]))
            for path in ("triage", "rubrics", "evaluate"):
                self.assertEqual((await client.post("/api/" + path, json={})).status_code, 503)

    async def test_unusable_provider_stays_offline(self):
        answers = "https://example.com/v1\nexample\n"
        with patch("sys.stdin", io.StringIO(answers)), patch("gateway.discover") as probe:
            probe.return_value = Gateway("https://example.com/v1/chat/completions",
                                         "example", ("writer",), ())
            self.assertIsNone(await configure())
        with patch("sys.stdin", io.StringIO(answers)), patch("gateway.discover") as probe:
            probe.side_effect = httpx.HTTPStatusError("Unauthorized", request=httpx.Request(
                "GET", "https://example.com/v1/models"), response=httpx.Response(401))
            self.assertIsNone(await configure())

    async def test_models_are_filtered_by_real_probabilities(self):
        def provider(request):
            self.assertEqual(request.headers["authorization"], "Bearer example")
            if request.method == "GET":
                self.assertEqual(request.url.path, "/v1/models")
                return httpx.Response(200, json={"data": [{"id": m} for m in ("classifier", "writer")]})
            self.assertEqual(request.url.path, "/v1/chat/completions")
            choice = {"message": {"content": "Yes"}}
            if json.loads(request.content)["model"] == "classifier":
                choice["logprobs"] = {"content": [{"token": "Yes", "logprob": -0.1}]}
            return httpx.Response(200, json={"choices": [choice],
                "usage": {"prompt_tokens": 10, "completion_tokens": 1, "total_tokens": 11}})

        original = httpx.AsyncClient

        def mock_client(**kwargs):
            return original(transport=httpx.MockTransport(provider), **kwargs)

        with patch("gateway.httpx.AsyncClient", mock_client):
            config = await discover("https://example.com/v1/chat/completions", "example")
        self.assertEqual(config.models, ("classifier", "writer"))
        self.assertEqual(config.classifiers, ("classifier",))
        self.assertEqual(config.choose("writer"), "writer")
        with patch.object(app.state, "gateway", config, create=True):
            async with original(transport=httpx.ASGITransport(app=app), base_url="http://demo") as client:
                email = dict(subject="Test", sender="a", receiver="b", text="Hi")
                response = await client.post("/api/triage?classifier=writer", json=email)
                self.assertEqual(response.status_code, 422)
                self.assertEqual(response.json()["usage"]["calls"], [])
