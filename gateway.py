"""Interactive provider setup for one demo process. No credentials go to the browser."""
import asyncio
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from getpass import getpass
import math
import sys

import httpx
from fastapi import HTTPException, Request

from provider import Tokens

BINARY_OPTIONS = dict(logprobs=True, top_logprobs=20, max_tokens=1)


@dataclass(frozen=True)
class Gateway:
    url: str
    key: str = field(repr=False)
    models: tuple[str, ...]
    classifiers: tuple[str, ...]

    def client(self, timeout):
        return httpx.AsyncClient(headers={"Authorization": f"Bearer {self.key}"}, timeout=timeout)

    def choose(self, model, *, classification=False):
        allowed = self.classifiers if classification else self.models
        if model is None:
            return self.classifiers[0]
        if model not in allowed:
            raise HTTPException(422, "Model unavailable for this task")
        return model


def gateway(request: Request) -> Gateway:
    config = getattr(request.app.state, "gateway", None)
    if not config or not config.classifiers:
        raise HTTPException(503, "Live inference is disabled")
    return config


def score(choice):
    token = choice["logprobs"]["content"][0]
    answer = token["token"].strip()
    if answer not in ("Yes", "No") or choice["message"]["content"].strip() != answer:
        raise ValueError("Invalid decision")
    logprob = token["logprob"]
    if type(logprob) not in (int, float) or not -9999 < logprob <= 0:
        raise ValueError("Invalid token probability")
    probability = math.exp(logprob)
    # Do not infer the missing alternate token from the emitted probability.
    p_yes = probability if answer == "Yes" else None
    if answer == "No":
        for alt in token.get("top_logprobs") or []:
            if alt["token"].strip() == "Yes" and -9999 < alt["logprob"] <= 0:
                p_yes = math.exp(alt["logprob"])
                break
    return dict(decision=answer, token_probability=probability, p_yes=p_yes)


def base_url(endpoint):
    url = httpx.URL(endpoint)
    if url.scheme not in ("http", "https") or not url.host or url.userinfo or url.query or url.fragment:
        raise ValueError("Invalid API base URL")
    path = url.path.rstrip("/").removesuffix("/chat/completions").removesuffix("/models")
    return str(url.copy_with(path=path or "/v1"))


async def discover(endpoint, key):
    base = base_url(endpoint)
    url = base + "/chat/completions"
    limit = asyncio.Semaphore(5)
    async with httpx.AsyncClient(headers={"Authorization": f"Bearer {key}"}, timeout=20) as client:
        response = await client.get(base + "/models")
        response.raise_for_status()
        models = tuple(sorted({item["id"] for item in response.json()["data"]
                               if isinstance(item, dict) and isinstance(item.get("id"), str)
                               and item["id"].strip()}))
        if not models:
            raise ValueError("No models")
        print(f"Found {len(models)} models. Testing one short Yes/No request per model.", flush=True)

        async def probe(model):
            messages = [{"role": "user", "content": "Is 2 greater than 1? Answer exactly Yes or No."}]
            try:
                async with limit:
                    response = await client.post(url, json=dict(model=model, messages=messages,
                                                               **options(model), **BINARY_OPTIONS))
                response.raise_for_status()
                data = response.json()
                score(data["choices"][0])
                Tokens.model_validate(data["usage"])
                return True
            except (httpx.HTTPError, KeyError, TypeError, IndexError, AttributeError, ValueError):
                return False

        passed = await asyncio.gather(*(probe(model) for model in models))
    classifiers = tuple(model for model, ok in zip(models, passed) if ok)
    return Gateway(url, key, models, classifiers)


def options(model):
    settings = {"temperature": 0}
    if "deepseek" in model.lower():
        settings["thinking"] = {"type": "disabled"}
    return settings


async def configure():
    try:
        endpoint = input("OpenAI-compatible API base URL (Enter for offline): ").strip()
        if not endpoint:
            return None
        key = (getpass("API key (Enter for offline): ") if sys.stdin.isatty()
               else input("API key (Enter for offline): ")).strip()
        if not key:
            return None
        config = await discover(endpoint, key)
        if config.classifiers:
            print("Classification models:", ", ".join(config.classifiers))
            return config
        print("No model returned usable Yes/No probabilities and token usage.")
    except (EOFError, OSError):
        pass
    except httpx.HTTPStatusError as exc:
        print(f"Model discovery failed (HTTP {exc.response.status_code}). Check the endpoint and key.")
    except (httpx.HTTPError, httpx.InvalidURL, ValueError, TypeError, KeyError):
        print("Could not read a valid model list. Check the API base URL and key.")
    return None


@asynccontextmanager
async def lifespan(app):
    app.state.gateway = await configure()
    if not app.state.gateway:
        print("Offline mode. Restart with a compatible API to enable live inference.", flush=True)
    try:
        yield
    finally:
        app.state.gateway = None
