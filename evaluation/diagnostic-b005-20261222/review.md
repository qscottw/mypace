# Why B-005 received full credit

22 December 2026 · Diagnostic only · MyPace V5

The [original email and HTTP candidate](../robustness-02/http/B-005.json) were held fixed except in the named controls. The [saved judgment](../robustness-02/http/B-005-judge.json) and all three repeats cite summary sentence 1 for the manual payment question and the retention request. Neither appears in the summary. Reply sentence 4 proposes checking availability. It does not acknowledge a request to prevent deletion.

## What changed the verdict

| Test on the original B-005 text | Manual payment in summary | Retention in summary | Retention in reply |
| --- | --- | --- | --- |
| V5, all checks | Credited | Credited | Credited |
| Remove “offer a specific check” | Credited | Credited | Credited |
| Add a general rule requiring the same action and object | Credited | Credited | Credited |
| One check per call, V5 | Missing | Missing | Credited |
| Move the SMS criterion behind both disputed summary checks | Missing | Missing | Untested |
| One reply check with thinking enabled | Untested | Untested | Missing |

**Summary.** In batch 5 the original order 0123456 and the reordered 1203456 contain the same seven checks with identical IDs and the same input length (752 tokens). Moving the correctly covered SMS criterion from first to third changed both following false positives to empty arrays. The three-check comparison 012 vs 120 replicated the effect. This is evidence of order sensitivity in this case. It does not establish the model's internal mechanism. When a valid paraphrase of each missing request was inserted, separate checks correctly credited both.

**Reply.** Asking whether a recording exists, whether it is still held or whether the call was recorded all earned retention credit. Omitting the reference to the recording removed that credit. Even with only the retention criterion, deleting the check allowance did not resolve this. At the original 1,200-token cap, switching on thinking alone separated the original reply (missing) from a paraphrase requesting prevention of deletion (credited). The same pair passed at a 2,120-token cap. A full reply judgment with thinking enabled ran out of space at 3,550 tokens. A full summary succeeded at that cap. Two 1,200-token full judgments with thinking produced unparseable outputs. Their finish reasons were not retained.

**Scoring.** [evaluate.py](../../evaluate.py) checks that the cited sentence exists, then awards the point for a nonempty evidence string. Each original run resolved on the first attempt per part. Offline replay reconstructed the saved evidence and score. Correcting only the three disputed positives gives 4/6 for summary and 6/7 for reply, leaving all other marks untouched. This is not a complete manual audit.

## Transfer and limits

Batch 4 used separate one-criterion calls for four new pairs. All four positive replies and all eight summary controls were scored correctly. Under a strict action-matching standard, replies about debit status or the current address were correctly rejected. Explaining a denial earned reconsideration credit, and checking for an overcharge earned refund credit. The latter is a plausible preliminary step. The test requires explicit acknowledgment of the conditional refund. These are diagnostic examples, not a population error estimate.

Batch 7 tested an extra RELATED verdict. It separated the two recording replies but rejected valid debit and address paraphrases and sometimes supplied no citations for FULL. Do not adopt that prompt based on this test.

**Next test.** Keep the accepted action, its prerequisites and completed outcomes distinct. Test isolated checks with reasoning on a held-out set of substitutions and valid paraphrases. Measure false positives, false negatives, parse failures and cost before changing V5. Keep unresolved judgments out of pass counts.

## Evidence

[observations.json](observations.json) contains 80 calls, 77 parsed outputs and three parse failures. The successful calls reported deepseek-v4-pro-0813. Each run starts from its named base body. Replace any top-level options in changes, then substitute system_prompt into the first message when present. Decode the second message as JSON, replace each listed user_fields value in full, preserve the recorded order of the checks, then serialize using Python json.dumps with ensure_ascii=False. Only the normalized outputs were retained.

| Batch | Purpose |
| --- | --- |
| 1–2 | Baseline, prompt edits, single checks, withheld body, omissions and valid paraphrases |
| 3 | More explicit criteria, reversed order, subsets and reasoning with original cap |
| 4 | Four new action contrasts |
| 5 | Criterion order and alternative wording |
| 6 | Full reasoning with higher cap |
| 7 | Alternative verdict format |
| 8–9 | Single retention check with reasoning at two caps |

Recorded token counts imply CNY 0.827 at repository rates. Allowing roughly CNY 0.083 for the two calls with missing usage gives about CNY 0.91 total. This is a tariff estimate. No original evaluations were overwritten.
