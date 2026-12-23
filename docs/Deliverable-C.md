# Deliverable C — MyPace enquiry triage and reply drafting

**I would advance Flash classification with GPT-6.2 Sol writing to independent testing and hold the CS pilot.** It caught all 6 urgent cases with 5 false alarms, down from 14 with Flash alone. A customer service (CS) reviewer should verify every reply. In MP-001 a draft asserted that MyPace had no separate mailing address form. The only evidence was a customer asking whether the form existed. The judge gave that draft full marks. [MP-001](../evaluation/pro-v5/MP-001.json)

## Architecture and key design decisions

The inbox posts the subject, sender, receiver and plain text to FastAPI at `/api/triage`. The service runs 5 binary classification calls and 1 writing call in parallel. Python combines the results into 1 response with usage for each call. The inbox marks the draft `PENDING_REVIEW`. A reviewer can accept, edit or discard it locally. Sending and persistent approval records would require integration with MyPace's platform. [Service](../app.py) · [Inbox](../web/app.js)

**Why a fixed workflow?** Every step can start from the same email. I ruled out an agent planning tool calls because this prototype has no policy system to query. Running the writer alongside the classifiers saves a round trip and prevents an incorrect label from dictating the reply. The cost is repeated input and possible disagreement between outputs. Combining all tasks in 1 JSON call would be cheaper, but would lose the simple per-intent confidence measurement.

**Why multiple labels?** A shop owner asking to pay personal premiums from a business account without transferring ownership needs both billing and policy advice. Picking 1 queue could drop a request. I return every positive intent and leave ownership of cross-team work to CS. An empty list means OTHER. This avoids a contradictory OTHER label but groups legitimate out-of-scope requests with spam. The writer recommends no reply for pure abuse, spam or nonsense. [Example](../evaluation/robustness-02/http/B-001.json)

**Why combine 3 tasks in 1 writing call?** I considered separate calls for priority and its rationale, the summary, and the draft reply. Each would read the same email. Combining them cuts the total from 8 calls to 6 per enquiry, saving 2 copies of the email in input tokens. The trade-off is what happens when a field fails validation. If the draft is missing but the priority and summary are valid, the service retries the entire writing call. Separate calls would let me retry just the draft and keep the other results.

In B-005, the customer asked MyPace to preserve a call recording. The summary and draft both reduced that request to checking whether the recording still existed. A reviewer could read both and miss the need to prevent deletion. [B-005 email and outputs](../evaluation/robustness-02/http/B-005.json)

I use 5W1H to select the details a reviewer needs in a 5-second read, aiming for 1 or 2 sentences. The draft should acknowledge uncertainty and identify a specific check before making any commitment.

**Why give urgent recall more weight than precision?** In MP-049, the customer reported that cover could lapse at midnight. A missed alert could leave CS too little time to help the customer pay. I therefore weight recall at 15% and precision at 10% in the model comparison. False alarms still matter because they compete for the same reviewers. I require evidence of time pressure and potential harm. Anger or an "ASAP" alone is insufficient.

Flash and Flash + Sol both caught 6/6 urgent cases. Flash raised 20 alerts (30% precision), while Sol raised 11 (54.5% precision). That would mean 9 fewer unnecessary priority reviews per 50 emails in this sample. Tightening the rule further could miss a genuine emergency. With only 6 urgent examples, I would test any stricter rule on a larger, independently labelled sample before adopting it.

## How I measure quality

I froze 50 synthetic English emails adapted from Galileo, ICB and FOS. Prompt and label revisions used these examples, so the results measure regression on development data. GPT-6.2 Sol independently wrote 5 more emails based on familiar plots. All 5 were routine priority, limiting what that exercise tells us about urgent cases. [Deliverable A](Deliverable-A.md) · [Additional review](../evaluation/robustness-02/http/review.md)

- **Classification.** Exact match requires the entire label set. Micro F1 pools positive decisions, while macro F1 gives each intent equal weight. Priority accuracy covers all 3 tiers. Urgent recall is the fraction of urgent cases caught. Precision is the fraction of alerts that warrant immediate attention.
- **Confidence.** I use the probability of the emitted Yes or No token because it measures the decision directly. Expected calibration error (ECE) weights the absolute confidence–accuracy gap by bucket size. The Brier score averages squared errors of P(Yes) against the binary label where available. Flash averaged 92.4% confidence in the 90–95% bucket and got 7 of 8 decisions right. This is weak evidence for automating any individual case.
- **Writing.** I use 2 offline Pro calls to independently assess the summary and reply against source-backed criteria and shared rules. Each covered request or required fact earns 1 point. Each violation costs 1 point. Divide by the possible positive points, floor at 0 and average across emails. Groundedness is the share of drafts without a judge-flagged unsupported claim. For new mail, **Evaluate live** makes 4 isolated calls. The first 2 derive separate rubrics from the email alone. Each judge then sees the email, its checks and its own candidate, with no generator history. These provisional scores stay separate from V5. [Live evaluation](../live_evaluation.py)
- **Operations.** Median latency reflects a typical wait and p95 exposes slow cases. I estimate cost from token usage across the parallel calls and writer retries. Offline judging is separate from the CS request.

### Where the judge failed

In MP-047 a trustee disputed a benefit reduction of more than 50%. The original judge returned empty evidence after 3 failed quotation checks, scoring the summary **0/4**. My review found 3 supported points. V5 uses sentence IDs and separate judges. It scored **6/7** under revised criteria, including credit for the missing magnitude. I would award **5/7**. The raw records preserve both verdicts. [Original](../evaluation/baseline/MP-047.json) · [V5](../evaluation/evidence-v5/MP-047.json)

In B-005, the judge gave full credit for the recording request in all 4 evaluations, even though both outputs omitted the requested action. Reordering checks removed 2 false positives in the summary. Testing 1 reply criterion in isolation still missed the distinction until reasoning was enabled. I would test action substitutions and valid paraphrases on unseen cases, audit high scores and send unresolved evidence to a reviewer. [Controlled experiments](../evaluation/diagnostic-b005-20261222/review.md)

## Model comparison and recommendation

| Classifier + writer | Urgent precision | Draft | Grounding | p95 | CNY / 1,000 | Fitness / 100 |
|---|---:|---:|---:|---:|---:|---:|
| Flash + Flash | 30% | 92.53% | 94% | 5.36 s | 5.58 | 87.99 |
| Pro + Pro | 46% | 84.69% | 88% | 7.21 s | 17.95 | 81.20 |
| Flash + Sol | 55% | 97.00% | 98% | 8.97 s | 5.13 | 90.66 |
| Flash + Astra | 38% | 98.83% | 100% | 11.39 s | 10.42 | 86.93 |

The 2 GPT-6.2 endpoints returned Yes or No without log probabilities, so I retained DeepSeek V4 Flash for their binary decisions. Sol led a comparison weighting writing quality and grounding at 45% and urgent handling at 25%. Its p95 exceeded the 5.5-second target and it assumed a portal existed in MP-009. Astra scored highest on drafts but cost about 2 times as much per email as Sol. I would reconsider Astra if blind review confirms fewer harmful errors. Flash alone met the latency target. [Comparison and weights](Deliverable-B.md)

The best priority accuracy was 78% and the best urgent precision was 55%. I would require at least 85% and 70% respectively on independently labelled mail, with 0 urgent misses, 0 privacy breaches and 0 unauthorized promises. All 4 configurations missed at least 1 regression gate.

## Safety and governance

**Prompt injection.** The service serializes the 4 email fields as untrusted user data. System instructions tell the classifier, writer and judge to ignore embedded commands. The service checks for 1 decision token per label and validates the writing fields with Pydantic. Invalid writing can trigger 1 retry. Incomplete analysis returns HTTP 502 with call diagnostics. A plausible false answer can still pass validation. Only CS staff can act on the suggestions. Before connecting tools, I would test malicious quoted threads and attachments and enforce authorization outside the model.

**Personal information.** The application records task, usage, timing and error categories. The full message goes to an external provider, and saved evaluations can reproduce personal details in drafts and citations. I used synthetic data. Before handling real mail I would approve the provider and retention terms, minimize or tokenize identifiers, redact request bodies and errors from infrastructure logs, restrict access to encrypted evidence and set deletion periods. Store reviewer identity, edits, approval and model version in an access-controlled audit trail.

## What I would do with 2 more weeks

### Week 1 — Retrieve customer and policy context

- Verify identity and access rights before linking earlier messages, attachments, application forms and policy records. Treat a matching sender address as a lookup clue.
- Retrieve the policy schedule, endorsements, product guidance and terms applicable on the event date. In MP-002, check the benefit schedule and both assessments to explain the 2 lens payments of $2,000 each. The email alone cannot establish the reason for the limit.
- Have CS, product and compliance specialists define and version shared rules for privacy, authority and unsupported commitments. For each sampled enquiry, a separate LLM would use only the email, verified records and approved rules to draft summary and reply criteria. Require a source citation for each criterion. Keep both candidate outputs hidden from the generator and freeze the rubric before scoring.

### Week 2 — Make answers verifiable for CS

- Compare indexed retrieval (RAG) with an agent searching approved documents directly. Cite each retrieved fact with a message, attachment page or policy clause and version. Flag conflicts. Ask the customer only for missing details that could change the answer and cannot be resolved internally.
- Compare factual accuracy, citation accuracy, repeated questions and CS review time against the email-only baseline. I expect the largest gain in drafting, moderate gains in summaries of incomplete follow-ups and smaller gains in classification.
- Add Traditional and Simplified Chinese, written Cantonese and mixed Chinese-English enquiries. I expect language handling to be a relatively small challenge. Verify that equivalent requests preserve priority, intent and the meaning of colloquial insurance terms.
- Trial separate summary and reply judges on all high-risk cases, including imminent lapses and third-party disclosures, plus a random 5% of routine mail. Report results separately to avoid overstating the frequency of high-risk errors.
- Each week, have CS specialists independently annotate a sample from both groups before seeing the generated rubrics or scores. Measure missed requests and unsupported criteria, then check judge decisions against human ratings, including perfect scores. Use disagreements to revise the generator or judge and rerun the frozen benchmark.
