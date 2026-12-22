"""Run the synthetic cases via the live REST endpoint and save replayable outputs."""
import asyncio
import json
from pathlib import Path

import httpx

WEB = Path(__file__).parent / "web"
CASES = json.loads((WEB / "cases.json").read_text())
OUTPUT = WEB / "results.json"


async def main():
    saved = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    async with httpx.AsyncClient(timeout=90, trust_env=False) as client:
        for case in CASES:
            key = case["id"]
            if key in saved:
                continue
            email = {k: case[k] for k in ("subject", "sender", "receiver", "text")}
            try:
                response = await client.post("http://127.0.0.1:8765/api/triage", json=email)
                response.raise_for_status()
            except httpx.HTTPError as error:
                if isinstance(error, httpx.HTTPStatusError):
                    print(key, [(c["task"], c.get("error")) for c in
                                error.response.json()["usage"]["calls"] if "error" in c], flush=True)
                else:
                    print(key, error, flush=True)
                continue
            saved[key] = response.json()
            tmp = OUTPUT.with_suffix(".tmp")
            tmp.write_text(json.dumps(saved, indent=2))
            tmp.replace(OUTPUT)
            print(key, saved[key]["classification"], flush=True)

    rows = [(c, saved[c["id"]]) for c in CASES if c["id"] in saved]
    correct = sum(set(c["label"]) == set(r["classification"]) for c, r in rows)
    priority = sum(c["priority"] == r["priority"] for c, r in rows)
    overlap = sum(len(set(c["label"]) & set(r["classification"])) for c, r in rows)
    size = sum(len(c["label"]) + len(r["classification"]) for c, r in rows)
    print(f"{len(rows)} cases, {correct} exact, {priority} priority, micro F1 {2*overlap/size if size else 0:.3f}")


if __name__ == "__main__":
    asyncio.run(main())
