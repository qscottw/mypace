# MyPace Life · Enquiry review

Review a customer email, check the proposed labels and priority, and review a draft reply before accepting, editing or discarding it. All 50 examples are synthetic. Review actions stay in the current browser session. The demo sends no email.

## Choose a starting point

| I want to… | Open in the demo | What I can inspect |
|---|---|---|
| Review saved predictions | [Golden Set](http://127.0.0.1:8765/#offline) | Search 25 emails and compare labels, drafts, scores and supporting quotes. |
| Try live inference | [Synthetic Dataset](http://127.0.0.1:8765/#live) | Browse the other 25 emails. With a provider configured, edit an example or write a new enquiry and run the full pipeline. |
| Compare models | [Evaluation Results](http://127.0.0.1:8765/#overview) | Inspect the overview, [scorecard](http://127.0.0.1:8765/#metrics), [case comparison](http://127.0.0.1:8765/#cases/MP-009/sol) and [judge audit](http://127.0.0.1:8765/#judge). |
| Read the case study | [Deliverables](http://127.0.0.1:8765/#docs/C) | Read deliverables A, B and C and this guide. |

Golden Set uses GS-001 through GS-025 and Synthetic Dataset uses SD-001 through SD-025. Case comparison accepts either the demo ID or the original MP ID. Each demo set contains 3 urgent, 17 normal and 5 low-priority emails. The recorded V5 experiments used all 50 emails before the demo split. These scores measure regression on development data.

**Without starting the server**, open [Results.html](Results.html) locally after cloning. It includes 200 saved predictions, 400 summary and reply judgments, and the write-ups. The localhost links above use the running demo.

## Golden Set examples

These 3 emails show how DeepSeek V4 Flash handled different customer requests. The scores come from the saved DeepSeek V4 Pro review. Each case ID opens the full prediction and the judge's supporting quotes.

| Case | Reference labels | Flash labels | Priority (reference → Flash) | Summary | Draft |
|---|---|---|---|---:|---:|
| [GS-005](evaluation/evidence-v5/MP-011.json) | ADDRESS_CHANGE, CLAIM | ADDRESS_CHANGE, CLAIM | Normal → Normal | 100% | 100% |
| [GS-018](evaluation/evidence-v5/MP-033.json) | CLAIM | CLAIM, POLICY_QUERY | Urgent → Urgent | 100% | 100% |
| [GS-002](evaluation/evidence-v5/MP-004.json) | COMPLAINT, POLICY_QUERY | COMPLAINT, POLICY_QUERY | Normal → Urgent | 60% | 66.67% |

### GS-005 · Re: claim lodged yesterday

> One thing I forgot yesterday. Been living with my daughter since April. Please change my postal address. Has the claim letter already gone out?

**Flash summary**

> Customer asks to change their postal address to their daughter's home, where they have lived since April, and asks whether the claim letter has already been sent following yesterday's claim.

Flash captured both requests. The draft asks for the new address and acknowledges that the letter's dispatch status still needs checking.

### GS-018 · Can I start this from the ward?

> My husband had a heart attack yesterday. Admissions need a payment guarantee by 2 pm today or I have to find the deposit myself.
>
> All our papers are at home and a pipe burst while we were here. I’ve got a photo of his medical card on my phone. Is that enough to get the hospital claim started? Please tell me who the ward should contact now.

**Flash draft excerpt**

> A photo of the medical card may help us locate the policy, but I cannot confirm it is enough to start a hospital claim until the details are checked.

Flash flagged the 2 pm deadline and added POLICY_QUERY. The reference treats the question about acceptable documentation as part of starting the claim.

### GS-002 · Please keep the recording

**Customer excerpt**

> I have the schedules. What I want is for someone to go back to what we actually asked for and tell me how we ended up with these two plans. We’ve priced up replacing them now and it’s a fair bit more each month. Would you consider that extra cost as part of my complaint?

**Flash summary**

> Customer asks that both life plans stay in force while the complaint is investigated, and wants to know how the plans ended up covering accidental death only. Customer also asks whether the extra monthly cost of replacing cover can be included in the complaint.

The summary earned 3 of 5 points. It missed the request in the subject line to preserve the recording and the customer's recollection that natural and accidental death carried the same benefit.

## Start the demo

From the repository root, with Python 3.12 and [uv](https://docs.astral.sh/uv/), run

```sh
uv sync --locked
uv run uvicorn app:app --host 127.0.0.1 --port 8765
```

1. **API base URL** — Press Enter for offline review, or enter the OpenAI-compatible base URL supplied by your provider, such as `https://provider.example/v1`.
2. **API key** — Enter the key at the hidden terminal prompt. Press Enter to skip live inference. The server keeps the key in memory for this session.
3. **Open [MyPace](http://127.0.0.1:8765/)** when startup finishes. The inbox starts on Golden Set. Restart the server to change providers.

Leaving either prompt empty skips provider calls. With both values present, the server requests `GET /models` and sends 1 short, potentially billable Yes/No probe per listed model to `POST /chat/completions`. If discovery fails or no model returns usable log probabilities and usage, the terminal explains the issue and the demo stays offline. Offline review, the evaluation report and the write-ups always work without a key.

## Run live inference

Select **Synthetic Dataset**, then choose 2 models in the upper left. The same model can fill both roles.

| Selector | Available choices | Responsibilities |
|---|---|---|
| Classification | Models that passed the Yes/No probability probe | 5 independent intent decisions and per-intent confidence |
| Writing & evaluation | All models listed by the provider | Priority and reason, summary, draft, 2 rubrics and 2 judges |

Select 1 of 25 editable examples or **New email**. Choose **Run inference** once. A normal run makes 10 calls.

1. The 5 classifiers, 1 writer and 2 rubric generators start in parallel. Each generator receives the original email alone.
2. Once both rubrics and the candidate outputs are ready, 2 judges run in parallel. Each receives the email, its own criteria and its own candidate.
3. Review the draft, scores, supporting quotes and usage. Editing the draft invalidates the live scores. **Re-evaluate draft** runs only the 4 evaluation calls.

The full pipeline requires chat completions with structured JSON and usage. Some listed models may lack these capabilities. Failed steps show an error and available usage. Live results stay separate from the saved V5 benchmark.

## Deliverables and evaluation evidence

| Document | Main question | Supporting files |
|---|---|---|
| [A · Performance metrics](docs/Deliverable-A.md#v5-source-review) | How do we measure accuracy, calibration and groundedness? | [50 frozen cases](data/cases.json) · [Global constraints](data/system-constraints.json) · [Thresholds](evaluation/thresholds.json) |
| [B · Model selection](docs/Deliverable-B.md) | Which configuration would we take forward, and why? | [Saved evaluation runs](evaluation/) |
| [C · Design and trade-offs](docs/Deliverable-C.md) | What failed, what are the risks and what comes next? | [New email reviews](evaluation/robustness-02/http/review.md) · [B-005 diagnostics](evaluation/diagnostic-b005-20261222/review.md) |

## Decision and saved results

**Advance Flash + Sol to independent testing. Hold the CS pilot.** All four configurations detected the six urgent cases. Sol reduced false alerts from 14 to 5 compared with Flash alone. Its draft grounding (98%) and p95 latency (8.97 s) missed the provisional thresholds of 99% and 5.5 s. Each link below opens the metrics for a run. Its directory also contains the manifest and one JSON record per email.

| Classifier + writer | Macro F1 | Urgent precision | Summary | Draft | Grounding | p95 | CNY / 1,000 | Fitness / 100 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Flash + Flash](evaluation/evidence-v5/metrics.json) | 86.81% | 30.00% | 92.68% | 92.53% | 94% | 5.36 s | 5.58 | 87.99 |
| [Pro + Pro](evaluation/pro-v5/metrics.json) | 82.58% | 46.15% | 87.92% | 84.69% | 88% | 7.21 s | 17.95 | 81.20 |
| [Flash + Sol](evaluation/sol-v5/metrics.json) | 86.48% | 54.55% | 98.50% | 97.00% | 98% | 8.97 s | 5.13 | 90.66 |
| [Flash + Astra](evaluation/astra-v5/metrics.json) | 85.80% | 37.50% | 97.77% | 98.83% | 100% | 11.39 s | 10.42 | 86.93 |

Flash and Pro are DeepSeek V4 models. Both GPT-6.2 endpoints omitted classification log probabilities, so Sol and Astra handled priority, summary and reply with Flash providing the five classification decisions. The hybrid runs used isolated services with a separate writer endpoint. All four saved configurations can be rescored locally.

These are development results. Pro judged every summary and draft, including its own. Grounding is the percentage of drafts with no unsupported claim flagged by the judge. Manual review found missed errors even at full marks.

## API and reproducibility

### Live API

`GET /api/models` lists the available `models` and compatible `classifiers`. The classification selector sets the `classifier` query parameter on triage. The other selector sets `model` on all 3 POST endpoints. Omitted choices default to the first compatible classifier. Live POST endpoints return HTTP 503 in offline mode.

#### Triage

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

#### Evaluation

1. `POST /api/rubrics` accepts the same 4 email fields as triage. Extra fields, including proposed answers, receive HTTP 422. Two independent calls see only the numbered subject and body. Each builds criteria for its own task. The service validates the cited sentence IDs, with 0 indicating the subject.
2. `POST /api/evaluate` accepts `email`, the returned `rubrics`, `summary` and `draft_reply`. Each judge sees the subject, body, its own checks and its own candidate sentences. The service excludes generator instructions, conversation history, model identity and the other candidate. Python resolves citations, applies global checks and calculates scores.

Both endpoints return per-call usage. Each uses 2 parallel requests with fresh messages. Incomplete results return HTTP 502 with available usage. Rubric and judge calls have no automatic retries. The caller supplies the rubric to the second endpoint, so treat this as a reviewer tool. For a production audit, persist approved rubric versions and bind each to its source email on the server.

Run `uv run python -m unittest test_live_evaluation` to check request isolation with a simulated provider.

### Refresh the saved inbox

data/cases.json preserves the annotated source. web/cases.json is the display copy with
synthetic contact fields. web/results.json contains the saved responses keyed by case ID.
Run `uv run python demo.py` against the running server to fill missing results and report
exact set accuracy, priority accuracy and micro F1. For a fresh benchmark move the existing
results file aside first. A full run makes at least 300 model calls. Run one batch at a time.
The saved examples are development data. Their scores include prompt iteration on examples
and successful retries. They are unsuitable for estimating independent test performance.

### Reproduce the benchmark

See [Deliverable A](docs/Deliverable-A.md) for scoring, costs and provisional gates.
The standalone benchmark CLI uses the original 4sapi configuration. For fresh paid runs set `FOURSAPI_API_KEY` in the environment, `.env` or `~/.config/mypace/env`. These credentials do not enable the interactive demo.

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

The active [dataset](data/cases.json) and [global rules](data/system-constraints.json)
are frozen by normalized SHA-256. The harness selects the reference version recorded
in each run. [Archived V5](data/cases.v5.json) retains the original check IDs for replay.
The active rubric uses **Must include** for requests and facts and **Must not include** for violations.
A summary reports the question. A reply addresses it within the available evidence.

The original baseline uses data/cases.v3.json and
evaluation/evidence-v4 uses data/cases.v4.json. Run `uv run python judge_checks.py`
for nine live controls (writes evaluation/judge-checks.json).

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
