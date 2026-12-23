"""Publish the frozen V5 evaluation as a read-only demo asset."""
import json

from evaluate import V5, PARTS, ROOT, SYSTEM_HASH, checks, golden, grade, invalid_quotes, save


def review_parts(case, prediction, verdict):
    items = checks(case)
    evidence = verdict["evidence"]
    parts = {}
    for part, field in PARTS.items():
        criteria = []
        for name, criterion in items.items():
            section, group, index = name.split(".")
            if section != part:
                continue
            source = None
            if index.isdigit():
                note = case["reference_notes"][part][group][int(index)]
                source = dict(field=note["source_field"], span=note["source_span"])
            if group == "must_address":  # Preserve the original evidence ID for lookup.
                group = "must_include"
            criteria.append(dict(group=group, criterion=criterion, source=source,
                                 quote=evidence[name]))
        parts[part] = dict(output=prediction[field], score=verdict["scores"][part],
                           criteria=criteria)
    return parts


def main():
    folder = ROOT / "evaluation/evidence-v5"
    run = json.loads((folder / "run.json").read_text())
    if run["gold"] != V5 or run["system_hash"] != SYSTEM_HASH:
        raise ValueError("The recorded run and reference files do not match")
    display = json.loads((ROOT / "web/cases.json").read_text())
    reviews = {}
    for case, email in zip(golden(V5), display, strict=True):
        key = case["id"]
        if (key, case["subject"], case["generated_text"]) != (email["id"], email["subject"], email["text"]):
            raise ValueError(f"Wrong email for {key}")
        row = json.loads((folder / f"{key}.json").read_text())
        prediction = row["prediction"]
        verdict = row["judge"]
        evidence = verdict["evidence"]
        items = checks(case)
        if invalid_quotes(evidence, prediction) or grade(items, evidence) != verdict["scores"]:
            raise ValueError(f"Invalid judgment for {key}")
        reviews[key] = review_parts(case, prediction, verdict)
    save(ROOT / "web/judgments.json", dict(model=run["judge"], cases=reviews))


if __name__ == "__main__":
    main()
