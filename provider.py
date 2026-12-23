import asyncio
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, ConfigDict, Field

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")
load_dotenv(Path.home() / ".config/mypace/env")
URL = "https://4sapi.org/v1/chat/completions"
slots = asyncio.Semaphore(12)


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True,
                              str_min_length=1)


class Email(Strict):
    subject: str = Field(max_length=1000, min_length=0)
    sender: str = Field(max_length=500)
    receiver: str = Field(max_length=500)
    text: str = Field(max_length=40000)


class Tokens(BaseModel):
    model_config = ConfigDict(extra="allow", strict=True)
    prompt_tokens: int = Field(ge=0)
    completion_tokens: int = Field(ge=0)
    total_tokens: int = Field(ge=0)


def usage(calls, elapsed=0):
    totals = {k: sum(c["usage"][k] for c in calls if c["usage"] is not None)
              for k in Tokens.model_fields}
    return dict(**totals, complete=all(c["usage"] is not None for c in calls),
                latency_ms=elapsed, calls=calls)
