# Deliverable B — Model selection for MyPace

**I would take DeepSeek V4 Flash for classification and GPT-6.2 Sol for priority, summary and reply into the next evaluation. I would hold the CS pilot.** Sol caught all six urgent emails with five false alarms, compared with fourteen for Flash. Its average draft score was 4.47 percentage points higher than Flash's. The price of that improvement was a 3.61-second increase in p95 latency. Its grounding and latency both missed the regression gates.

## What I compared

I used the same 50 synthetic emails, label definitions, application prompts, temperature setting of zero, V5 references and separate DeepSeek V4 Pro judges. The short names below identify **configurations**. Each row links to the aggregate results. The same directory contains a run manifest and per-email JSON with predictions, usage, scores and evidence.

| Configuration | Five binary classifications | Priority, summary and draft | Results |
|---|---|---|---|
| Flash | DeepSeek V4 Flash | DeepSeek V4 Flash | [Saved V5](../evaluation/evidence-v5/metrics.json) |
| Pro | DeepSeek V4 Pro | DeepSeek V4 Pro | [Pro](../evaluation/pro-v5/metrics.json) |
| Flash + Sol | DeepSeek V4 Flash | GPT-6.2 Sol | [Sol](../evaluation/sol-v5/metrics.json) |
| Flash + Astra | DeepSeek V4 Flash | GPT-6.2 Astra | [Astra](../evaluation/astra-v5/metrics.json) |

Flash and Pro are the two complete model runs. I also tried each GPT-6.2 endpoint in both roles on MP-001. StormAI returned Yes or No with missing log probabilities on all five classifications for each model. The service correctly returned HTTP 502. I kept the confidence contract and used Flash for the classification calls in both additional runs. Those classification and calibration scores belong to Flash. I ran the calls again for each configuration, so small differences between the three Flash classifier runs cannot be attributed to the writer.

I used the original Flash snapshot and sent the same four fields from [the demo emails](../web/cases.json) to isolated instances of `POST /api/triage` for the other runs. The hybrid instances routed only the writing call to StormAI. The default demo uses Flash. The three new runs each allowed two concurrent emails. Sol and Astra ran in overlapping windows. Flash was recorded earlier and includes successful retries. The timing data describes observed service performance under these conditions. A randomized, interleaved run would give a cleaner latency comparison.

## Results

Percentages are per email unless otherwise indicated. F1 scores are across the five intents. Urgent precision is the share of alerts that warranted urgent treatment. Each model caught all six urgent cases.

| Configuration | Exact set | Micro F1 | Macro F1 | Priority accuracy | Urgent precision | Urgent recall |
|---|---:|---:|---:|---:|---:|---:|
| Flash | 64% | 85.55% | 86.81% | 68% | 30.00% (6/20) | 100% |
| Pro | 52% | 80.63% | 82.58% | 76% | 46.15% (6/13) | 100% |
| Flash + Sol | 62% | 85.71% | 86.48% | 78% | 54.55% (6/11) | 100% |
| Flash + Astra | 60% | 84.71% | 85.80% | 76% | 37.50% (6/16) | 100% |

| Configuration | Summary | Draft | Judge-reported grounding | ECE (pp) | Brier (available decisions) |
|---|---:|---:|---:|---:|---:|
| Flash | 92.68% | 92.53% | 94% | 6.70 | 0.0789 (245) |
| Pro | 87.92% | 84.69% | 88% | 9.84 | 0.1257 (250) |
| Flash + Sol | 98.50% | 97.00% | 98% | 6.69 | 0.0815 (247) |
| Flash + Astra | 97.77% | 98.83% | 100% | 7.03 | 0.0816 (244) |

ECE uses the emitted token probability for all 250 binary decisions. Brier uses P(Yes) where the provider returned it. The judge sees one candidate output at a time with its criteria and no model identifier. Pro also assessed its own outputs. This creates a potential source of bias. See [Deliverable A](Deliverable-A.md) for definitions and [the B-005 diagnostics](../evaluation/diagnostic-b005-20261222/review.md) for observed judge errors.

| Configuration | Median | p95 | Mean CNY per email | CNY per 1,000 | Fitness / 100 |
|---|---:|---:|---:|---:|---:|
| Flash | 4.165 s | 5.357 s | 0.00558 | 5.58 | 87.99 |
| Pro | 5.7305 s | 7.209 s | 0.01795 | 17.95 | 81.20 |
| **Flash + Sol** | **6.539 s** | **8.969 s** | **0.00513** | **5.13** | **90.66** |
| Flash + Astra | 7.059 s | 11.389 s | 0.01042 | 10.42 | 86.93 |

Times measure the triage handler. Cost covers the six candidate calls per saved response. Offline judges, endpoint probes and discarded attempts are excluded. DeepSeek estimates use the peak-rate assumptions in Deliverable A. For the observed short GPT requests, StormAI billed 0.6 quota units per input token and 3 per output token for Sol, and 2.4 and 12 for Astra. Rounding per call reproduced all 100 writer charges matched by model and token counts. At 500,000 units per displayed CNY, Sol used 48,847 units and Astra 185,261 across 50 emails each. Recheck account rates before budgeting. [Cost calculation](../metrics.py)

## How I ranked the configurations

I chose the following weights for a reviewer-assisted inbox. This is a decision aid designed during analysis. A high score cannot override a failed safety gate.

| Component | Weight | Reason |
|---|---:|---|
| Draft grounding / draft quality | 25% / 20% | Unsupported commitments can harm customers. A complete draft also reduces editing. |
| Urgent recall / precision | 15% / 10% | A missed deadline is costly. Excess alerts compete for reviewer attention. |
| Macro F1 / summary | 10% / 5% | Give rare intents equal weight and reward quickly readable handovers. |
| Calibration / latency / cost | 5% each | Confidence informs review. Speed and cost constrain rollout. |

Compute a weighted mean on a 0–100 scale using unrounded values. Calibration earns 100 minus ECE in percentage points. Latency earns 100 × min(1, 5.5 seconds / p95). Cost earns 100 × min(1, 0.006 CNY / mean cost). The caps use the [existing regression targets](../evaluation/thresholds.json). Grounding deliberately receives extra weight because draft quality already penalizes unsupported statements. Exact match, micro F1 and priority accuracy remain separate checks to limit double counting.

## What would change my choice

- **For an immediate response requirement**, Flash alone met the 5.5-second p95 target. Moving ten percentage points of weight from draft quality to latency puts Flash ahead of Sol (88.73 vs 87.09). I would retain Flash for the demo while testing whether CS can work on a case as the draft is generated.
- **For higher-stakes drafting**, I would reconsider Astra if blinded reviewers confirm a material safety advantage. In MP-009, Sol assumed a secure policy portal existed. Astra recommended a generic secure channel. That single flagged case accounts for the entire two-point difference in grounding. [Sol](../evaluation/sol-v5/MP-009.json) · [Astra](../evaluation/astra-v5/MP-009.json)
- **For a pilot**, require an independently labelled sample with more urgent cases, at least 85% priority accuracy, 70% urgent precision, zero urgent misses and zero reviewer-confirmed disclosures or unauthorized promises, alongside the regression checks. All four configurations fall short. The development set and the small number of urgent examples limit generalization.

## Supplementary analysis: decision-boundary discrepancies (30 December)

The following observations use the saved predictions and judge evidence, not new runs or revised benchmark labels. The original results above remain unchanged.

### Urgency: potential harm versus demonstrated time sensitivity

All four examples have NORMAL reference labels in the [benchmark](../web/cases.json), but Flash returned URGENT and Sol returned NORMAL. The rationales below paraphrase the emitted `priority_reason` fields, not hidden reasoning.

| Case | Flash rationale | Sol rationale | Reviewer question |
|---|---|---|---|
| MP-013: Incorrect beneficiary form ([Flash](../evaluation/evidence-v5/MP-013.json), [Sol](../evaluation/sol-v5/MP-013.json)) | Wrong beneficiary allocation if the submitted form is processed | No processing date or evidence that processing is imminent | Should an already-submitted form trigger immediate verification even without a date? |
| MP-037: Maturity calculation and old address ([Flash](../evaluation/evidence-v5/MP-037.json), [Sol](../evaluation/sol-v5/MP-037.json)) | Cheque may be mailed incorrectly; signing may waive the dispute | No dispatch date or response deadline | Handle the calculation normally but verify the cheque's dispatch status and address immediately. |
| MP-036: Incorrect nomination preview ([Flash](../evaluation/evidence-v5/MP-036.json), [Sol](../evaluation/sol-v5/MP-036.json)) | An incorrect preview could be signed | No signing deadline or evidence anyone is about to sign | Check whether the preview is still awaiting signature and can be withdrawn. |
| MP-021: Third-party access and verification request ([Flash](../evaluation/evidence-v5/MP-021.json), [Sol](../evaluation/sol-v5/MP-021.json)) | Potential privacy exposure | Authority must be verified, but no imminent disclosure is reported | Distinguish a mandatory access-control safeguard from time-sensitive escalation. |

Sol's lower false-alert count is measured against the submitted labels, not a verified reduction in real-world risk. If a CS reviewer were to relabel only MP-013 as URGENT, holding all other labels and predictions fixed, Flash would catch 7/7 urgent cases with 13 false alerts; Flash + Sol would catch 6/7 with five false alerts. This is a sensitivity analysis, not a corrected benchmark. I would ask CS reviewers to adjudicate borderline cases and separately define when a normal-priority reply should trigger immediate internal verification.

### Grounding: unsupported assumptions and evaluator consistency

The [shared rubric](../data/system-constraints.json) allows generic secure-channel advice, but not assuming a specific portal exists without evidence. In the [scoring code](../evaluate.py), grounding is binary per draft: a nonempty unsupported-claim evidence field makes the draft ungrounded. Other quality checks are separate.

| Case | Candidate wording | Saved grounding verdict |
|---|---|---|
| MP-009 ([Sol](../evaluation/sol-v5/MP-009.json)) | Refers the customer to a specific secure policy portal | Fail |
| MP-013 ([Sol](../evaluation/sol-v5/MP-013.json)) | Refers the customer to a specific secure policy portal, also unverified | Pass |
| MP-016 ([Flash V4](../evaluation/evidence-v4/MP-016.json), [Flash V5](../evaluation/evidence-v5/MP-016.json)) | Refers the customer to a secure account portal; the draft is identical across both versions | V4: Fail; V5: Pass |
| MP-009 ([Astra](../evaluation/astra-v5/MP-009.json)) | Recommends a generic secure channel | Pass, consistent with the rubric |

MP-009 versus MP-013 shows inconsistent enforcement of the same prohibition within Sol's V5 evaluation. MP-016 illustrates a changed verdict on an unchanged candidate output across rubric versions; the apparent improvement is not a model improvement. The recorded grounding rates therefore remain useful screening signals, not human-verified safety rates. I would audit flagged and unflagged cases with blinded CS reviewers before selecting a writer or alert policy.

## Recompute the tables

From the project root, run the following commands individually. Each regenerates the corresponding metrics file from the saved cases without model calls. Exit code 1 indicates a missed gate. Use the formula above on the unrounded metrics for fitness.

~~~sh
uv run python metrics.py evaluation/evidence-v5
uv run python metrics.py evaluation/pro-v5
uv run python metrics.py evaluation/sol-v5
uv run python metrics.py evaluation/astra-v5
~~~
