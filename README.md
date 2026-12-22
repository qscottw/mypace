# MyPace enquiry review

Run in WSL from /home/scott/projects/mypace with Python 3.12 and uv.

```sh
uv sync --locked
uv run uvicorn app:app --host 127.0.0.1 --port 8765
```

Open http://127.0.0.1:8765/ . The 50 saved analyses load without model calls.
New email, edited email and Run live analysis use the 4sapi.org gateway. Review actions
are local to the current page. Reloading resets them. There is no delivery integration.

For live runs set FOURSAPI_API_KEY in the environment, .env or ~/.config/mypace/env
(in precedence order). See .env.example for model overrides. Restart after changing settings.

## REST

```sh
curl -sS http://127.0.0.1:8765/api/triage -H 'Content-Type: application/json' \
  -d '{"subject":"Post","sender":"alex@example.com","receiver":"support@mypace.example","text":"Can I change my mailing address next month?"}'
```

Five independent binary calls and one writing call run concurrently. Only the four email
fields reach the models. Each classification is a list of all Yes decisions. An empty
list means Other. Confidence is exp(logprob) for the emitted token. For a No decision
the score measures confidence in absence. decisions[label].p_yes is the positive token
probability, null when unavailable in the top 20. Probabilities are raw and uncalibrated.
Priority, priority_reason, summary and draft_reply come from the writer. All drafts start
in PENDING_REVIEW. Spam, pure abuse and incoherent text use a no-reply recommendation.

usage.calls contains each model, task, elapsed milliseconds and provider token counts.
The totals include an extra writing attempt if the first returns usage but invalid output.
Latency is wall time. HTTP 422 indicates invalid input, 503 missing credentials, 502 missing
or invalid provider results. Partial totals have complete=false. Unknown usage is null.

## Demo regression

data/cases.json preserves the annotated source. web/cases.json is the display copy with
synthetic contact fields. web/results.json contains the saved responses keyed by case ID.
Run `uv run python demo.py` against the running server to fill missing results and report
exact set accuracy, priority accuracy and micro F1. For a fresh benchmark move the existing
results file aside first. A full run makes at least 300 model calls. Run one batch at a time.
The saved examples are development data. Their scores include prompt iteration on examples
and successful retries. They are unsuitable for estimating independent test performance.

## Deliverable A

See [Deliverable A](docs/Deliverable-A.md) for scoring, costs and provisional gates.
Run from the repository root with the same provider credentials as the API.

```sh
uv run python evaluate.py --out evaluation/run-002
```

Use a new directory each time. Live evaluation calls the current triage handler directly,
then judges only the two written outputs. It never sends the rubric to the candidate.
Use --saved with a new --out directory to rejudge web/results.json. Both modes incur
provider costs. For a local replay of the recorded results without provider calls:

```sh
uv run python metrics.py evaluation/baseline
```

To rerun the seven judge controls with the provider, use `uv run python judge_checks.py`.
The command replaces evaluation/judge-checks.json. The frozen V3 references live in
data/cases.json. Its normalized SHA-256 is checked in evaluate.py. Changes require a
new benchmark revision. Keep web/cases.json free of reference notes.
