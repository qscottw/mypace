"""Rebuild aggregate metrics from a completed run, with no model calls."""
import json
import math
import statistics
import sys
from pathlib import Path

from app import RULES, ROOT


def rate(count, total):
    return 100 * count / total if total else 0


def prf(expected, predicted):
    tp = len(expected & predicted)
    return dict(support=len(expected), predicted=len(predicted), tp=tp,
                precision=rate(tp, len(predicted)), recall=rate(tp, len(expected)),
                f1=rate(2 * tp, len(expected) + len(predicted)))


def calibration(pairs):
    buckets = []
    for lo, hi in [(0, .5), (.5, .7), (.7, .8), (.8, .9), (.9, .95), (.95, .99), (.99, 1)]:
        group = [(p, correct) for p, correct in pairs if lo <= p < hi or p == hi == 1]
        if group:
            conf, accuracy = (100 * statistics.mean(x) for x in zip(*group))
            buckets.append(dict(low=lo, high=hi, n=len(group), confidence=conf,
                                accuracy=accuracy, gap=abs(conf-accuracy)))
    return dict(buckets=buckets, ece=sum(b["gap"]*b["n"] for b in buckets)/len(pairs))


def cost(model, usage):
    # StormAI writer rates observed on the short V5 inputs. See Deliverable B.
    if model in {"gpt-6.2-sol", "gpt-6.2-astra"}:
        units_per_input = 0.6 if model == "gpt-6.2-sol" else 2.4
        units = units_per_input * (usage["prompt_tokens"] + 5 * usage["completion_tokens"])
        return round(units) / 500_000

    # Peak CNY per million tokens at the assumed 0.8 group multiplier.
    input_rate, output_rate, cache_rate = {
        "deepseek-v4-flash": (3, 9, .1), "deepseek-v4-pro": (9, 27, .3)
    }[model]
    cached = usage.get("prompt_tokens_details", {}).get("cached_tokens", 0)
    return .8 * ((usage["prompt_tokens"]-cached)*input_rate +
                 usage["completion_tokens"]*output_rate + cached*cache_rate) / 1_000_000


def report(folder, cases=None):
    from evaluate import GOLD, V5, V4, SYSTEM_HASH, golden, checks, grade, invalid_quotes
    run = json.loads((folder / "run.json").read_text())
    if run["gold"] in (GOLD, V5, V4) and run.get("system_hash") != SYSTEM_HASH:
        raise ValueError("This run uses a different golden set")
    frozen_cases = golden(run["gold"])
    if cases is not None and cases != frozen_cases:
        raise ValueError("Run and benchmark disagree")
    cases = frozen_cases
    rows = {}
    failures = []
    for c in cases:
        key = c["id"]
        path = folder / f"{key}.json"
        row = json.loads(path.read_text()) if path.exists() else {}
        if "scores" not in row.get("judge", {}):
            failures.append(key)
        else:
            evidence = row["judge"]["evidence"]
            if invalid_quotes(evidence, row["prediction"]):
                raise ValueError(f"Unverified evidence in {key}")
            row["judge"]["scores"] = grade(checks(c), evidence)
            rows[key] = row
    if failures:
        raise RuntimeError(f"FAIL: incomplete cases {failures}")
    n = len(cases)
    predictions = {k: row["prediction"] for k, row in rows.items()}
    gold = {(c["id"], label) for c in cases for label in c["label"]}
    pred = {(k, label) for k, r in predictions.items() for label in r["classification"]}
    by_label = {label: prf({i for i,l in gold if l == label}, {i for i,l in pred if l == label})
                for label in RULES}
    mismatched = sorted({k for k, _ in gold ^ pred})
    exact = rate(n-len(mismatched), n)
    urgent = prf({c["id"] for c in cases if c["priority"] == "URGENT"},
                 {k for k,r in predictions.items() if r["priority"] == "URGENT"})
    priority = rate(sum(c["priority"] == predictions[c["id"]]["priority"] for c in cases), n)
    pairs = []
    squared = []
    for k, result in predictions.items():
        if set(result["decisions"]) != set(RULES):
            raise ValueError(f"Missing decisions for {k}")
        for label, d in result["decisions"].items():
            truth = (k,label) in gold
            pairs.append((d["token_probability"], (d["decision"] == "Yes") == truth))
            if d["p_yes"] is not None:
                squared.append((d["p_yes"] - truth)**2)
    cal = calibration(pairs)
    writing = {}
    for part in ["summary", "reply"]:
        scores = [r["judge"]["scores"][part] for r in rows.values()]
        writing[part] = dict(mean=statistics.mean(s["percent"] for s in scores),
                             grounded=rate(sum(s["grounded"] for s in scores), n),
                             penalties=sum(s["penalties"] for s in scores),
                             hits=sum(s["hits"] for s in scores), possible=sum(s["possible"] for s in scores))
    times = sorted(r["usage"]["latency_ms"] for r in predictions.values())
    costs = {k: sum(cost(call["model"], call["usage"]) for call in r["usage"]["calls"])
             for k,r in predictions.items()}
    judge_calls = [a for row in rows.values() for a in row["judge"]["attempts"]]
    judge_cost = sum(cost(run["judge"], a["usage"]) for a in judge_calls if a["usage"])
    metrics = dict(exact=exact, micro_f1=prf(gold,pred)["f1"],
                   macro_f1=statistics.mean(s["f1"] for s in by_label.values()),
                   priority=priority, urgent_recall=urgent["recall"], urgent_precision=urgent["precision"],
                   summary=writing["summary"]["mean"], reply=writing["reply"]["mean"],
                   grounded=writing["reply"]["grounded"], ece=cal["ece"],
                   p95_ms=times[math.ceil(.95*n)-1], mean_cny=statistics.mean(costs.values()))
    thresholds = json.loads((ROOT / "evaluation/thresholds.json").read_text())
    if set(thresholds) != set(metrics):
        raise ValueError("Threshold configuration is incomplete")
    gates = {}
    for key, bound in thresholds.items():
        passed = metrics[key] <= bound if key in {"ece","p95_ms","mean_cny"} else metrics[key] >= bound
        gates[key] = dict(value=metrics[key], threshold=bound, passed=passed)
    data = dict(n=n, metrics=metrics, gates=gates, passed=all(g["passed"] for g in gates.values()),
                by_label=by_label, mismatched=mismatched, urgent=urgent, writing=writing,
                calibration=cal, brier=statistics.mean(squared) if squared else None,
                brier_n=len(squared), median_ms=statistics.median(times), costs_cny=costs,
                judge_cost_cny=judge_cost, judge_missing_usage=sum(not a["usage"] for a in judge_calls),
                judge_calls=len(judge_calls))
    (folder / "metrics.json").write_text(json.dumps(data, indent=2)+"\n")
    print("PASS" if data["passed"] else "FAIL", metrics)
    return data


if __name__ == "__main__":
    sys.exit(0 if report(Path(sys.argv[1]))["passed"] else 1)
