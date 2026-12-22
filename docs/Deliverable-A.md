# Deliverable A — Enquiry triage and draft evaluation

**Decision: PASS for the provisional regression benchmark. Hold the CS pilot.**
DeepSeek V4 Flash matched all labels on 32 of 50 emails. It surfaced all six urgent
cases, but 14 of its 20 alerts were false positives. That volume would make the
priority queue difficult to use. Drafts remain subject to human review.

## Benchmark and reproducibility

The frozen [V3 benchmark](../data/cases.json) contains 50 synthetic English enquiries,
including multi-intent requests, incomplete histories, third-party access attempts,
spam and abuse. All 50 were used during development. Labels were revised after
reviewing disagreements with Flash, so scores describe this development benchmark.
An independent sample is needed to estimate performance on new enquiries.

Each record has a label list (empty means Other), priority and **separate summary and
reply reference notes**. The source excerpts describe how the examples were written.
They never reach the candidate or judge. The candidate sees only subject, sender,
receiver and text. The judge sees the subject, text, two candidate outputs and checks.
The harness verifies the dataset hash before scoring.

From the repository root, after setup in the [README](../README.md), run a fresh regression:

```sh
uv run python evaluate.py --out evaluation/run-002
```

Use a new output folder for each run. The command invokes the current triage handler
and the judge, saves each prediction, evidence and usage, and exits nonzero for an
incomplete run or missed threshold. The [recorded baseline](../evaluation/baseline/run.json)
uses previously saved Flash predictions so that the label and rubric changes can be
assessed on identical outputs. Recompute metrics locally without API charges:

```sh
uv run python metrics.py evaluation/baseline
```

## Classification and priority

Exact match requires the entire unordered label set to agree. Micro F1 pools all
positive decisions. Macro F1 gives the five intents equal weight. Priority accuracy
requires the correct tier. Urgent precision measures alert workload and recall
measures the risk of missing a time-sensitive case.

| Intent | Reference positives | Precision | Recall | F1 |
|---|---:|---:|---:|---:|
| Policy query | 29 | 82.8% | 82.8% | 82.8% |
| Premium billing | 15 | 82.4% | 93.3% | 87.5% |
| Address change | 9 | 100% | 88.9% | 94.1% |
| Claim | 16 | 88.2% | 93.8% | 90.9% |
| Complaint | 13 | 65.0% | 100% | 78.8% |

Complaint was over-predicted seven times. MP-013 is a customer correcting their own
form. The model interpreted that mistake as dissatisfaction with the insurer.

## Summary and reply scoring

DeepSeek V4 Pro checks each note for semantic agreement. Each **must_address** hit
earns one point for covering a request. Each **must_include** hit earns one for a
required fact, safeguard or next step. Each **must_not_include** violation costs one.
A combined note requires all its parts. Empty groups carry no weight.

**Score = 100 × max(0, hits − violations) / number of positive notes.**
Calculate this separately for each output and average the 50 percentages equally.
For example, three hits out of four and one violation score 50%. No-reply cases
earn their positive point by recommending no response.

| Output | Positive hits | Prohibitions violated | Mean case score |
|---|---:|---:|---:|
| Summary | 160 / 174 | 0 / 50 | 93.0% |
| Draft reply | 182 / 188 | 0 / 50 | 97.1% |

The judge independently checks for unsupported facts or commitments. Groundedness
is the percentage of drafts without a flagged claim. It flagged none in 50 drafts.
This check is reported separately to avoid double penalties. Policy terms, payments
and authorization are unknown. The expected response acknowledges the request and
identifies what must be verified. For example, [MP-009](../evaluation/baseline/MP-009.json)
asks whether an employer can pay. A definitive approval or refusal would be unsupported.

Coverage does not measure reading speed. Summaries averaged 38.4 words and 28 of 50
exceeded the 35-word prompt target. [MP-004](../evaluation/baseline/MP-004.json) scored
50% on both outputs and omitted the request to review the sales recording.

### Judge checks and limitations

The judge is blinded to candidate model identity. Python checks all IDs, requires
every nonempty quote to occur in the corresponding output and computes the score.
Seven cases initially had invalid evidence. Re-evaluation resolved the quotation
errors. [Seven controlled checks](../evaluation/judge-checks.json) passed, covering a
valid reply, paraphrase, omission, invented permission, invented requirement,
false summary and missing intent. Re-run with `uv run python judge_checks.py`.

These controls cover one scenario and the models share a family. Exact quotes
cannot establish semantic correctness. In [MP-047](../evaluation/baseline/MP-047.json)
the judge gave the summary zero despite its explicit mention of the trustee's
complaint and missing notices. The raw score is retained for reproducibility.
The draft also mentions a specific secure portal without verified availability.
A reviewer should adjudicate such cases and sample high scores before relying on
the apparent 100% groundedness.

## Confidence calibration

For each email, five independent binary decisions provide 250 observations.
Confidence is the raw probability of the **emitted** Yes or No token. Accuracy
counts correct decisions in that bin, including true negatives. Bins include
the lower boundary, with 100% included in the final bin.

| Confidence | Decisions | Mean confidence | Accuracy | Absolute gap (pp) |
|---|---:|---:|---:|---:|
| Under 50% | 1 | 49.97% | 0.00% | 49.97 |
| 50–70% | 6 | 61.15% | 66.67% | 5.52 |
| 70–80% | 13 | 74.16% | 38.46% | 35.70 |
| 80–90% | 9 | 85.70% | 66.67% | 19.03 |
| 90–95% | 8 | 92.40% | 87.50% | 4.90 |
| 95–99% | 22 | 97.16% | 86.36% | 10.80 |
| 99–100% | 191 | 99.89% | 96.34% | 3.56 |

Expected calibration error (ECE) is the count-weighted mean absolute gap, **6.70 pp**.
The positive-class Brier score, mean squared error of P(Yes) against the binary
label, is **0.0789** on 245 decisions. Five lacked a Yes token in the returned
top 20. Their emitted-token confidence still contributes to ECE. The two highest
bins together contain ten errors. Human review remains important at high confidence.

## Latency and cost

Median pipeline latency was **4.165 s**, nearest-rank p95 **5.357 s**. The six
calls normally run concurrently. Recorded requests consumed 102,156 tokens.
Average estimated cost was **CNY 0.00558 per email**, about CNY 5.58 per 1,000.
Timing covers the triage handler and excludes offline judging.

The estimate uses the [4sapi public tariff](https://4sapi.org/api/pricing) at
weekday peak rates, assuming a 0.8 group multiplier. CNY per million uncached
input, output and cached input tokens respectively: Flash 3 / 9 / 0.1 and
Pro 9 / 27 / 0.3. Account tier and time of day affect actual charges.
The 62 retained judge attempts cost an estimated CNY 0.656 in total. These
figures cover saved attempts only. Earlier failed runs, discarded retries and
judge controls are excluded. The snapshot cannot estimate first-attempt reliability.

## Pass/fail criteria

The [provisional thresholds](../evaluation/thresholds.json) were set after observing
this run to detect regressions. All gates must pass. One case changes accuracy by
two percentage points. With six urgent cases, the 95% recall gate permits zero misses.

| Metric | Observed | Regression gate |
|---|---:|---:|
| Exact match | 64.0% | ≥ 62% |
| Micro / macro F1 | 85.55% / 86.81% | ≥ 85% / 86% |
| Priority accuracy | 68% | ≥ 66% |
| Urgent recall / precision | 100% / 30% | ≥ 95% / 29% |
| Summary / reply | 93.0% / 97.1% | ≥ 92% / 96% |
| Judge-reported draft groundedness | 100% | ≥ 99% |
| ECE | 6.70 pp | ≤ 7 pp |
| P95 latency | 5.357 s | ≤ 5.5 s |
| Mean candidate cost | CNY 0.00558 | ≤ CNY 0.006 |

**Before a supervised CS pilot**, require the same gates on independent emails,
with priority accuracy ≥ 85%, urgent precision ≥ 70%, zero missed urgent examples
and zero reviewer-confirmed privacy breaches or unauthorized promises. These tighter
requirements limit avoidable escalations and protect customers where a single error
could expose personal data or misrepresent cover. The current run falls short on
priority accuracy and urgent precision. Independent safety review is pending.

[Machine-readable results and per-email costs](../evaluation/baseline/metrics.json)
