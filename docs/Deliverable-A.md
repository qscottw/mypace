# Deliverable A — Agent performance metrics

**V3 regression: PASS. V4 and V5 regression: FAIL. Supervised CS pilot: HOLD.** DeepSeek V4 Flash
identified all six urgent emails, but 14 of its 20 alerts were false alarms.
The tables below report V3 with saved Flash predictions and a DeepSeek V4 Pro judge.
See the [V5 source review](#v5-source-review) for the current results.

## A golden set

The frozen [V3 benchmark](../data/cases.v3.json) contains 50 synthetic English enquiries,
including multi-intent requests, incomplete histories, third-party access attempts,
spam and abuse. All 50 were used during development. Labels were revised after
reviewing disagreements with Flash, so scores describe this development benchmark.
An independent sample is needed to estimate performance on new enquiries.

Each record has a label list (empty means Other), priority and **separate summary and
reply reference notes**. The source excerpts describe how the examples were written.
They never reach the candidate or judge. The candidate sees only subject, sender,
receiver and text. The judge sees the subject, text, two candidate outputs and checks.
The harness verifies the dataset hash before scoring.

### Dataset provenance: story and style

The 50 evaluation emails are synthetic, not production customer correspondence. I separated the business scenario (the story) from the way a customer might express it (the style). The source breakdown below is counted from the [annotated cases](../data/cases.json).

| Reference source | Cases | Role in generating stories | Example |
|---|---:|---|---|
| [Galileo Agent Leaderboard v2, Insurance split](https://huggingface.co/datasets/galileo-ai/agent-leaderboard-v2/viewer/adaptive_tool_use/insurance) | 28 | Synthetic first-person insurance enquiries and multi-intent servicing scenarios, such as beneficiary changes, premiums, claims and addresses | [MP-001](https://huggingface.co/datasets/galileo-ai/agent-leaderboard-v2/viewer/adaptive_tool_use/insurance?row=81): temporary mailing address for a touring customer |
| Hong Kong Insurance Complaints Bureau (ICB), published cases | 11 | Real dispute patterns, including medical claims, critical illness definitions and benefit limits | [MP-016](https://www.icb.org.hk/files1/2024-2025-Case11-E.pdf): a second course of laser treatment was declined |
| UK Financial Ombudsman Service (FOS), published decisions | 11 | Complex life insurance servicing and sales disputes, including lapse, maturity, missed notices and misleading cover | [MP-004](https://www.financial-ombudsman.org.uk/decision/DRN-4139962.pdf): a dispute about the life cover sold to a couple |

**Story:** Extract a short plot and adapt it into a new customer situation. ICB and FOS documents are adjudicator accounts, not original customer emails. Galileo is itself synthetic. The adapted cases introduce fresh circumstances, separate requests, missing information, timing constraints and negative cases. The source decision does not establish the correct response or the actual terms of a MyPace policy.

**Style:** Write from the customer's first-person perspective, rather than reproducing an ombudsman's description. Vary length, fluency, formality, shorthand, mixed-language fragments and the amount of historical context. The frozen emails range from 6 to 418 words (median 75): MP-009 is a terse question about company payment of a personal premium; MP-014 begins with a Spanish greeting and a short payment question; MP-037 and MP-040 are detailed, chronological disputes. No separate external email-style corpus is recorded in the repository. The [saved robustness-generation request](../evaluation/robustness-02/request.json) explicitly illustrates this separation: select source plots, invent new circumstances and write in distinct customer voices.

**Traceability:** Each case records its source ID and URL, a short source excerpt, the plot and the adaptation. The candidate and judge never receive the source excerpts or adjudication outcomes. Labels and assessment criteria are derived from the generated email, not the source decision. This is a development benchmark; an independently collected and labelled sample of real enquiries is still needed to validate production performance.

### Metric definitions and evaluated configuration

Deliverable A evaluates the **Flash-only candidate pipeline** with **DeepSeek V4 Pro as the offline judge**. Five independent DeepSeek V4 Flash Yes/No calls produce the intent labels and token probabilities; a sixth Flash call produces priority, summary and draft reply. Pro assesses the written outputs against the rubric, but does not produce the candidate answers. V3 is the historical evaluation of those saved predictions; V5 rejudges the same candidate outputs using revised email-evidence criteria and separate summary and reply judge calls. [Deliverable B](Deliverable-B.md) compares other candidate configurations, including Flash + Sol and Flash + Astra.

| Metric | How it is measured | Unit or denominator |
|---|---|---|
| Exact label-set accuracy | All predicted intent labels must match the reference set; no extra or missing labels | Correct emails / 50 |
| Micro F1 | Pool TP, FP and FN over all five binary intents; compute 2TP / (2TP + FP + FN) | 250 possible email-intent decisions |
| Macro F1 | Compute F1 separately for each intent and average the five scores equally | Five intent classes |
| Priority accuracy | Match the reference priority tier (URGENT, NORMAL or LOW) exactly | Correct emails / 50 |
| Urgent recall / precision | Recall = correct urgent alerts / reference urgent cases; precision = correct urgent alerts / predicted urgent alerts | 6 reference urgent cases; Flash predicted 20 alerts |
| Summary / draft quality | Judge identifies covered positive criteria and violated prohibitions separately; score = 100 x max(0, hits - violations) / positive criteria, then average per-email scores | 50 individual output scores for each task |
| Draft grounding | Binary per draft: no unsupported claim flagged by the judge = grounded | Grounded drafts / 50; not a human-verified safety rate |
| Expected calibration error (ECE) | Bin emitted Yes/No token confidence; average absolute confidence-accuracy gaps weighted by bin sample size | 250 binary intent decisions; percentage points |
| Brier score | Mean squared error between P(Yes) and the reference binary label | 245 available P(Yes) estimates in the saved Flash run |
| Median / p95 latency | Sort saved per-email triage durations; report the median and nearest-rank 95th percentile | 50 end-to-end candidate invocations; excludes offline judging |
| Mean cost | Sum estimated input/output/cache token charges across the six candidate calls and average over emails | CNY/email; excludes offline judges and discarded attempts |

The metrics evaluate different properties: label matching and priority use deterministic reference comparisons; writing quality and grounding depend on judge evidence; calibration checks token confidence; latency and cost measure operational constraints. See [metrics.py](../metrics.py) and [evaluate.py](../evaluate.py) for the calculation code and the exact saved results below.

## Task-quality metrics

### Classification and priority

| Metric | Result |
|---|---:|
| Exact label-set accuracy | 32/50 (64%) |
| Micro F1 | 85.55% |
| Macro F1 | 86.81% |
| Priority accuracy | 34/50 (68%) |
| Urgent recall | 6/6 (100%) |
| Urgent precision | 6/20 (30%) |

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

The model incorrectly flagged seven enquiries as complaints. [MP-013](../evaluation/baseline/MP-013.json) is a customer correcting their own
form. The model interpreted that mistake as dissatisfaction with the insurer.

### Summary and draft reply quality

DeepSeek V4 Pro checks each note for semantic agreement. Each **must_include** hit earns 1 point.
A summary captures the customer's requests and material facts. A reply addresses those
requests and includes any required safeguards or next steps.
Each **must_not_include** violation costs 1 point.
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

## Calibration

Five binary decisions per email give 250 observations across the 50 emails.
In the 90–95% bucket, seven of eight decisions were correct (87.5%) against
92.4% mean confidence. These probabilities apply to individual intents.
The harness does not estimate confidence in the whole label set.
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

## Operational metrics

One invocation processes one email. The five classifiers and the writer normally
run concurrently. Timing covers the triage handler and excludes offline judging.

| Metric | Recorded baseline |
|---|---:|
| Median latency | 4.165 s |
| p95 latency (nearest rank) | 5.357 s |
| Estimated mean cost per invocation | CNY 0.00558 |
| Estimated cost per 1,000 emails | CNY 5.58 |
| Tokens across 50 emails | 102,156 |

The estimate uses the [4sapi public tariff](https://4sapi.org/api/pricing) at
weekday peak rates, assuming a 0.8 group multiplier. CNY per million uncached
input, output and cached input tokens respectively: Flash 3 / 9 / 0.1 and
Pro 9 / 27 / 0.3. Account tier and time of day affect actual charges.
The 62 retained judge attempts cost an estimated CNY 0.656 in total. These
figures cover saved attempts only. Earlier failed runs, discarded retries and
judge controls are excluded. The snapshot cannot estimate first-attempt reliability.

## A pass/fail bar

### Automated regression check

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

### Supervised CS pilot decision

**Hold the pilot.** Apply all regression gates to a new, independently labelled
sample and tighten the following requirements before involving CS staff.

| Pilot requirement | Baseline evidence | Reason |
|---|---|---|
| Priority accuracy ≥ 85% | 34/50 (68%) | Limit misrouting to at most 15% of enquiries. |
| Urgent precision ≥ 70% | 6/20 (30%) | Keep false alarms to at most three in ten alerts. |
| No missed urgent cases | 6/6 detected | A missed deadline can harm a customer. Six examples give limited assurance. |
| No reviewer-confirmed privacy breaches or unauthorized promises | Human audit pending | A single disclosure or false commitment can harm a policyholder. |

[Machine-readable results and per-email costs](../evaluation/baseline/metrics.json)

## V4 evidence review

I reviewed the subject and body of each of the 50 messages. Isolated V4 Pro calls
proposed points from numbered customer sentences only. I selected and rewrote
criteria against the source before rescoring. I had previously seen some outputs,
so this is a source-based revision with model assistance, not a blind human study.

The [V4 references](../data/cases.v4.json) contain 300 case-specific checks.
Each records the field and an exact source span. Matching is semantic. MP-009
has one summary check for the corporate payer question. The need to verify the
payment rule belongs to the reply. [Shared constraints](../data/system-constraints.json)
supply 55 applicable positive checks and 200 prohibitions. Each triggered prohibition
costs one point per output. The unsupported-claim rule also determines groundedness.
The formula and regression thresholds remain those used for V3.

Separate calls for summary and reply select numbered candidate sentences. Python
extracts the cited text. Unresolved invalid references fail the run. The candidate
outputs are identical across versions. Changes in scores reflect both the rubric
and judge procedure, so their individual effects cannot be inferred.

| Measure | V3 | V4 |
|---|---:|---:|
| Mean summary score | 93.0% | 95.37% |
| Mean draft score | 97.1% | 93.87% |
| Drafts without a flagged unsupported claim | 100% | 92% |
| Recorded judge calls | 62 | 100 |

V4 passed the summary gate and missed draft quality (96%) and groundedness (99%).
The judge awarded 149/162 summary points and 186/193 draft points before five draft
penalties. Scores average per-email percentages. All [nine controls](../evaluation/judge-checks-v4.json)
passed, but inspection found two material limits.

- [MP-047](../evaluation/evidence-v4/MP-047.json) scored 5/6. The judge credited a
  fall of more than half even though the summary said only that the benefit fell.
  Sentence IDs establish provenance, not entailment.
- Ten replies directed customers to a portal without evidence of its availability.
  Only four of those replies drew an unsupported-claim flag, one for another issue.
  The recorded 92% therefore overstates grounding under the stated rules.

The [raw V4 metrics](../evaluation/evidence-v4/metrics.json) retain those judgments.
Replay with `uv run python metrics.py evaluation/evidence-v4`. The expected exit code
is 1 until a new run clears the gates.

## V5 source review

For [V5](../data/cases.v5.json), the coding assistant wrote new criteria directly
from the subject and body of each email. DeepSeek first entered this revision
after the references were frozen, as the evaluator. The author had seen earlier
experiments, so the review was not blind. Each of the 318 email-specific criteria
has an exact source span. The shared rules add 55 positive checks and 200
prohibitions. For MP-003, the summary captures the choice between waiting and
paying. The reply is checked separately for an automatic retry and manual payment.

| Metric | V4 | V5 | Gate |
|---|---:|---:|---:|
| Summary | 95.37% | 92.68% | 92% |
| Draft | 93.87% | 92.53% | 96% |
| Draft grounding | 92% | 94% | 99% |

All 50 candidate predictions matched the V4 records exactly.
The same judge and global constraints produced 145/162 summary hits and 197/211
reply hits with four reply penalties. All [nine controls](../evaluation/judge-checks-v5.json)
passed. The [recorded results](../evaluation/evidence-v5/metrics.json) still fail the
draft and grounding gates. The judge missed the unverified portal in MP-016 this
time. The apparent improvement in grounding reflects a missed flag on the same
reply. In [MP-047](../evaluation/evidence-v5/MP-047.json), the judge again credited
the magnitude of the benefit reduction without numerical support. Direct review
supports 5/7 summary points, compared with the recorded 6/7.

Replay V5 with `uv run python metrics.py evaluation/evidence-v5`. A failed gate
returns exit code 1.

## Re-run the evaluation

From the repository root, after setup in the [README](../README.md), run a fresh regression:

```sh
uv run python evaluate.py --out evaluation/run-$(date +%Y%m%d-%H%M%S)
```

Use a new output folder for each run. Set `FOURSAPI_API_KEY` before running. Live calls incur provider charges.
The command invokes the current triage handler
and the judge, saves each prediction, evidence and usage, and exits nonzero for an
incomplete run or missed threshold. The [recorded baseline](../evaluation/baseline/run.json)
uses previously saved Flash predictions so that the label and rubric changes can be
assessed on identical outputs. Recompute metrics locally without API charges:

```sh
uv run python metrics.py evaluation/baseline
```
