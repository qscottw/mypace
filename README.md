# MyPace Life · Enquiry triage and reply drafting

A customer service reviewer can inspect a synthetic email, compare the suggested labels with the reference, read the priority reason and summary, and accept, edit or discard a draft. The review is local. Sending email is outside the demo.

## Start here

After cloning the repository, open [Results.html](Results.html) in a browser. The report runs offline with embedded data. It includes the three write-ups, four model configurations, 200 predictions and 400 separate summary and draft judgments on 50 synthetic emails.

| Review question | Where to look |
|---|---|
| How does the system work and what would I ship? | [Deliverable C · Design and recommendation](docs/Deliverable-C.md) |
| Which configuration performed best? | [Deliverable B · Model selection](docs/Deliverable-B.md) |
| How were the labels, calibration and writing scores measured? | [Deliverable A · Metrics](docs/Deliverable-A.md#v5-source-review) and the [frozen V5 emails](data/cases.json) |
| What evidence supports each score? | Use **Case review** in Results.html. Select MP-009 to compare the payment advice, or MP-047 to check the missing size of the benefit cut. |
| How reliable is the evaluator? | Read **Judge audit** in Results.html, the [five new email reviews](evaluation/robustness-02/http/review.md) and the [B-005 controlled experiments](evaluation/diagnostic-b005-20261222/review.md). |

## Decision and saved results

**Advance Flash + Sol to independent testing. Hold the CS pilot.** All four configurations detected the six urgent cases. Sol reduced false alerts from 14 to 5 compared with Flash alone. Its draft grounding (98%) and p95 latency (8.97 s) missed the provisional thresholds of 99% and 5.5 s. Each link below opens the metrics for a run. Its directory also contains the manifest and one JSON record per email.

| Classifier + writer | Macro F1 | Urgent precision | Summary | Draft | Grounding | p95 | CNY / 1,000 | Fitness / 100 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Flash + Flash](evaluation/evidence-v5/metrics.json) | 86.81% | 30.00% | 92.68% | 92.53% | 94% | 5.36 s | 5.58 | 87.99 |
| [Pro + Pro](evaluation/pro-v5/metrics.json) | 82.58% | 46.15% | 87.92% | 84.69% | 88% | 7.21 s | 17.95 | 81.20 |
| [Flash + Sol](evaluation/sol-v5/metrics.json) | 86.48% | 54.55% | 98.50% | 97.00% | 98% | 8.97 s | 5.13 | 90.66 |
| [Flash + Astra](evaluation/astra-v5/metrics.json) | 85.80% | 37.50% | 97.77% | 98.83% | 100% | 11.39 s | 10.42 | 86.93 |

Flash and Pro are DeepSeek V4 models. Both GPT-6.2 endpoints omitted classification log probabilities, so Sol and Astra handled priority, summary and reply with Flash providing the five classification decisions. The hybrid runs used isolated services with a separate writer endpoint. The included live service defaults to Flash on 4sapi. All four saved configurations can be rescored locally.

These are development results. Pro judged every summary and draft, including its own. Grounding is the percentage of drafts with no unsupported claim flagged by the judge. Manual review found missed errors even at full marks.

## Run the inbox

From the extracted project root in WSL or Linux, use Python 3.12 and [uv](https://docs.astral.sh/uv/).

```sh
uv sync --locked
uv run uvicorn app:app --host 127.0.0.1 --port 8765
```

Open the [inbox](http://127.0.0.1:8765/) and select **Results** to open the [evaluation report](http://127.0.0.1:8765/results/) in a separate tab. The 50 saved analyses and the report load without model calls.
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
provider costs. To recompute the four V5 comparisons without provider calls, run each command individually. Each writes metrics.json in the corresponding folder. Exit code 1 is expected for all four recorded runs because at least one threshold was missed.

```sh
uv run python metrics.py evaluation/evidence-v5
uv run python metrics.py evaluation/pro-v5
uv run python metrics.py evaluation/sol-v5
uv run python metrics.py evaluation/astra-v5
```

The active [V5 dataset](data/cases.json) and [global rules](data/system-constraints.json)
are frozen by normalized SHA-256. The harness selects the reference version recorded
in each run. The original baseline uses data/cases.v3.json and
evaluation/evidence-v4 uses data/cases.v4.json. Run `uv run python judge_checks.py`
for nine live controls (replaces evaluation/judge-checks-v5.json).

For V5 each criterion was written directly from the email subject and body. The
historical V4 proposal generator in annotate.py is excluded from V5 annotation.
For subsequent revisions, write short individual checks, attach exact source spans,
select applicable global rules, and freeze a new version before opening candidate
answers. Keep reference notes out of the web inbox.

### Reviewing saved scores

In the inbox, select Summary or Draft reply under Rubrics & LLM judge. Expand a
criterion for its original email evidence or global rule and the judge's citation.
The Saved V5 label identifies historical scores. Live evaluation uses the current summary and draft. Editing the draft invalidates its live evaluation.
Use `uv run python export_review.py` to regenerate web/judgments.json from the
recorded V5 evaluation. No model calls are made during export or display.


### Evaluate a new or edited reply

Select **Evaluate live** below a draft. For a new email, run **Analyze email** first. Evaluation is optional and adds 4 model calls to the usual 6 triage calls. The inbox displays the score, source text, judge citations and separate evaluation usage. Live rubrics are provisional and kept outside the frozen benchmark.

1. `POST /api/rubrics` accepts the same 4 email fields as triage. Extra fields, including proposed answers, receive HTTP 422. Two independent calls see only the numbered subject and body. Each builds criteria for its own task. The service validates the cited sentence IDs, with 0 indicating the subject.
2. `POST /api/evaluate` accepts `email`, the returned `rubrics`, `summary` and `draft_reply`. Each judge sees the subject, body, its own checks and its own candidate sentences. The service excludes generator instructions, conversation history, model identity and the other candidate. Python resolves citations, applies global checks and calculates scores.

Both endpoints return per-call usage. Each uses 2 parallel requests with fresh messages. Incomplete results return HTTP 502 with available usage. The live path makes no automatic retries. The default rubric model and judge are DeepSeek V4 Pro. Set `RUBRIC_MODEL` to select a different generator. The caller supplies the rubric to the second endpoint, so treat this as a reviewer tool. For a production audit, persist approved rubric versions and bind each to its source email on the server.

Run `uv run python -m unittest test_live_evaluation` to check request isolation with a simulated provider.
