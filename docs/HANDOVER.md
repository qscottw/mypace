# MyPace project handover

Updated 22 December 2026 · WSL Ubuntu · /home/scott/projects/mypace

**Supervised pilot on hold.** The demo supports human review of life insurance enquiries. The current V5 benchmark misses the reply quality and groundedness thresholds. The judge also awarded full credit to drafts with errors found during manual review. Start with the [V5 results](../evaluation/evidence-v5/metrics.json) and [five fresh emails](../evaluation/robustness-02/http/review.md).

## Start the demo

Run from WSL with Python 3.12 and uv. If the inbox is already available at http://127.0.0.1:8765/ use the running instance.

~~~sh
cd /home/scott/projects/mypace
uv sync --locked
uv run uvicorn app:app --host 127.0.0.1 --port 8765
~~~

- Open the inbox and select one of the 50 saved emails. Compare the reference labels with the predictions. Expand a Summary or Draft reply criterion to inspect the original evidence and judge citation. This uses local files.
- **The judge panel always describes the saved V5 candidate.** Editing a draft or running a fresh analysis leaves the historical scores on screen. Review actions reset on reload. Sending mail is outside the demo.
- Live analysis uses the 4sapi.org gateway. Set `FOURSAPI_API_KEY` in the process environment, project `.env` or `~/.config/mypace/env`, in that order of precedence. Restart after changing settings. See [.env.example](../.env.example) for model overrides. StormAI was used separately to generate test emails.

## Live service

For a live smoke test, run this from a second WSL terminal. Each successful request normally makes six billable calls.

~~~sh
curl -sS http://127.0.0.1:8765/api/triage \
  -H 'Content-Type: application/json' \
  -d '{"subject":"Post","sender":"alex@example.com","receiver":"support@mypace.example","text":"Can I change my mailing address next month?"}'
~~~

[app.py](../app.py) defines the sole business endpoint, `POST /api/triage`. The candidate receives only subject, sender, receiver and text. Five independent binary classifiers and one writer run concurrently, defaulting to DeepSeek V4 Flash.

| Response | How to interpret it |
|---|---|
| `classification` | All Yes labels. An empty list represents Other, including pure spam, abuse and incoherent enquiries. |
| `confidence`, `decisions` | Confidence is the emitted token probability. For No, a high value means confidence in absence. Use `decisions[label].p_yes` for positive probability. It can be null if Yes falls outside the returned tokens. |
| `priority`, `priority_reason` | URGENT requires evidence of imminent harm or loss. NORMAL covers routine action and disputes. LOW covers general information and non-actionable mail. |
| `summary`, `draft_reply`, `review_status` | One or two summary sentences and an English draft pending human review. Pure spam, abuse or nonsense receives a no-reply recommendation. |
| `usage` | Aggregate tokens, elapsed time and per-call data. An invalid writer response with usage can trigger one retry. Check `complete` before interpreting totals. |

For HTTP 422 check the four input fields. For 503 check the service credentials. For 502 inspect `usage.calls` for the failed task and preserve the failed response alongside retries.

### Classification boundaries

Use `RULES` in [app.py](../app.py) for the exact prompt. Count multiple actionable requests, including conditional ones. Exclude negated requests and resolved history.

- **POLICY_QUERY** covers terms, eligibility, status and servicing. A business paying a personal premium can raise both eligibility and billing questions.
- **PREMIUM_BILLING** covers premium payments, collection, arrears and refunds. Medical bills and claim payouts fall outside this label.
- **ADDRESS_CHANGE** covers residential or postal changes. A login email change alone falls under Other.
- **CLAIM** covers actual losses, claims, decisions and explicit claims process questions. Hypothetical benefits generally belong to POLICY_QUERY.
- **COMPLAINT** requires a grievance or escalation. A neutral request for reconsideration alone is insufficient.

## Evaluation and evidence

[Deliverable A](Deliverable-A.md) opens with the historical V3 benchmark. Use its V5 section for the current assessment. [Deliverable C](Deliverable-C.md) covers MP-047 and the two-week plan. The original 50 synthetic English emails were used during development, including prompt and label revisions. Treat the gates as provisional regression checks.

| V5 saved predictions, 50 cases | Result | Gate |
|---|---:|---:|
| Exact label set / micro F1 / macro F1 | 64% / 85.55% / 86.81% | 62% / 85% / 86% |
| Priority accuracy | 68% | 66% |
| Urgent recall / precision | 100% (6/6) / 30% (6/20) | 95% / 29% |
| Summary | 92.68% | 92% |
| **Draft reply** | **92.53%** | **96%** |
| **Draft groundedness** | **94%** | **99%** |
| Expected calibration error | 6.70 percentage points | At most 7 |
| p95 triage latency / mean triage cost | 5,357 ms / CNY 0.00558 | 5,500 ms / CNY 0.006 |

Brier score was 0.07885 across 245 available positive probabilities. Fourteen of 20 urgent alerts were false positives. Groundedness measures the fraction of drafts where the judge flagged no unsupported claim. Human review found missed violations.

### Where the scores come from

1. [data/cases.json](../data/cases.json) holds V5 labels, priority and separate reference notes. Write each criterion from the original email and cite an exact subject or body span. Select applicable [global rules](../data/system-constraints.json). Freeze references before viewing candidate outputs. The historical V4 annotation generator is outside this V5 workflow.
2. [evaluate.py](../evaluate.py) checks frozen hashes and calls DeepSeek V4 Pro separately for summary and reply. Each judge sees the subject, email body, its own candidate sentences and applicable checks. The service response excludes both judges. The temporary HTTP wrapper used in the robustness experiment is absent from the running app.
3. Each covered `must_address` or `must_include` earns one point. Each `must_not_include` violation deducts one. Divide the nonnegative total by the possible positive points, then average case percentages. Inspect the sentence evidence alongside the score.
4. [metrics.py](../metrics.py) applies [thresholds.json](../evaluation/thresholds.json). [export_review.py](../export_review.py) builds [web/judgments.json](../web/judgments.json) from the V5 records. The inbox reads [web/cases.json](../web/cases.json) and [web/results.json](../web/results.json).

### Reproduce or refresh

Run from the project root. The first command rewrites the V5 metrics file locally. **Exit code 1 is expected for the recorded V5 gate failure.** The second command regenerates the saved judge panel. Both use local data.

~~~sh
uv run python metrics.py evaluation/evidence-v5
uv run python export_review.py
~~~

The following operations incur provider charges. Use a fresh output directory for each evaluation.

- To rejudge the saved candidates, run `uv run python evaluate.py --saved --out evaluation/rejudge-001`. This isolates evaluator changes.
- For service-level tests, submit emails through HTTP to `/api/triage` and save requests, responses and retry attempts. [demo.py](../demo.py) fills missing saved results through HTTP. The default live mode of `evaluate.py` calls the Python handler in process, so use the HTTP path for end-to-end testing.
- [judge_checks.py](../judge_checks.py) runs nine controlled MP-009 examples. Running it replaces [the saved controls](../evaluation/judge-checks-v5.json). Preserve a copy before comparing prompt versions.

## Robustness findings and next work

[Round 1](../evaluation/robustness-01/review.md) used five emails written in the project conversation. For [round 2](../evaluation/robustness-02/request.json), StormAI GPT-6.2 Sol independently selected five plots from the original Galileo, ICB and FOS pool. The [generated messages](../evaluation/robustness-02/generation.json) were reviewed and [references](../evaluation/robustness-02/references.json) written before triage. These are fresh wordings of familiar plots. All five priorities were NORMAL.

**Use the [HTTP review](../evaluation/robustness-02/http/review.md) for round 2.** The parent directory also contains earlier in-process predictions. All five HTTP cases received full summary and reply marks. B-003 required a retry after HTTP 502. Review these cases first.

| Case | Manual finding |
|---|---|
| B-002 | The draft approved sending documents the following week without verified rules and requested both paid duplicates before confirming which were needed. |
| B-004 | The draft confused a beneficiary with an asset and suggested completing paperwork before confirming consent requirements. |
| B-005 | The customer requested preservation of a recording. Both outputs discussed checking existence. The summary also omitted whether manual payment had been explained. |

- **Judge validity.** Compare the [B-005 output](../evaluation/robustness-02/http/B-005.json) with [judge citations](../evaluation/robustness-02/http/B-005-judge.json). Three additional evaluations of the fixed texts reproduced the same full scores and evidence. Add controlled pairs that change the requested action while keeping the business object fixed. Include valid paraphrases and test unseen pairs before changing the judge prompt. MP-047 was a separate historical quotation validation problem.
- **Classifier repeatability.** The same B-005 HTTP request produced PREMIUM_BILLING P(Yes) values of 4.72%, 91.44% and 70.40%. The cause is unresolved. Keep repeated predictions separate from repeated judging of a fixed response.
- **Next two weeks.** Follow [Deliverable C](Deliverable-C.md). First retrieve authorized customer history, attachments and applicable policy terms. Then validate citations, clarify only material gaps, and compare multilingual enquiries in written Cantonese, Traditional and Simplified Chinese and mixed Chinese-English. Production rubric generation remains a proposal. Use source evidence and keep candidate answers hidden during rubric creation.
