"""Deterministic bilingual instruction fixtures. Answers are calculated by Python,
not an AI teacher, outside API, private user data, or model-generated text.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path

DATA_VERSION = "azad-instruction-procedural-v1"
LANGS = ("fa", "en")
TASKS = ("parity", "compare", "addition", "copy", "count")


def format_prompt(prompt, context=""):
    return f"{context}\n\nکاربر: {prompt}\nدستیار:"


def split_for(group):
    # The same semantic input is always assigned to the same split in both languages.
    bucket = int(hashlib.sha256((DATA_VERSION + ":" + group).encode()).hexdigest()[:8], 16) % 20
    return "train" if bucket < 14 else "validation" if bucket < 17 else "test"


def records():
    data = []
    def add(task, key, fa, en, fa_answer, en_answer=None):
        group = f"{task}:{key}"
        for lang, prompt, answer in (("fa", fa, fa_answer), ("en", en, fa_answer if en_answer is None else en_answer)):
            data.append({"task": task, "language": lang, "group": group,
                         "split": split_for(group), "prompt": prompt, "answer": str(answer),
                         "origin": "deterministic-procedural"})
    for n in range(100):
        add("parity", n, f"{n} زوج یا فرد؟", f"{n} even or odd?",
            "زوج" if n%2==0 else "فرد", "even" if n%2==0 else "odd")
    for a in range(15):
        for b in range(15):
            add("compare", f"{a},{b}", f"مقایسه: {a} و {b}", f"Compare: {a} and {b}",
                ">" if a>b else "<" if a<b else "=")
            add("addition", f"{a},{b}", f"حاصل {a}+{b}؟", f"Sum {a}+{b}?", a+b)
    for letter in "ABCDEFGHIJKLMNPQRSTUVXYZ":
        for n in range(10):
            code = letter + str(n)
            add("copy", code, f"فقط کد: {code}", f"Copy code only: {code}", code)
    for symbol in ("x", "o", "*", "#", "a", "b", "c", "z"):
        for n in range(1, 13):
            seq = " ".join([symbol] * n)
            add("count", f"{symbol},{n}", f"تعداد: {seq}", f"Count: {seq}", n)
    return data


def validate(data, context=96):
    unique = set()
    groups = {}
    counts = Counter()
    for r in data:
        if r["language"] not in LANGS or r["task"] not in TASKS or r["split"] != split_for(r["group"]):
            raise ValueError("Invalid fixture metadata or split")
        if r["origin"] != "deterministic-procedural" or not r["answer"]:
            raise ValueError("Invalid fixture provenance or answer")
        key = (r["language"], r["prompt"])
        if key in unique:
            raise ValueError("Duplicate prompt")
        unique.add(key)
        group = r["group"]
        groups.setdefault(group, set()).add((r["split"], r["language"]))
        if len(format_prompt(r["prompt"]).encode()) + 1 + max(len(r["answer"].encode())+1, 12) > context:
            raise ValueError("Prompt/answer exceed experimental context")
        counts[(r["split"],r["language"],r["task"])] += 1
    for g, pairs in groups.items():
        if pairs != {(split_for(g), lang) for lang in LANGS}:
            raise ValueError("Incomplete or leaking bilingual semantic group")
    if len(counts) != 3 * len(LANGS) * len(TASKS):
        raise ValueError("Missing task/language/split")
    return {"schema": DATA_VERSION, "records": len(data), "semantic_groups": len(groups),
            "splits": {s:sum(r["split"]==s for r in data) for s in ("train","validation","test")},
            "task_language_split_counts":{"_".join(k):v for k,v in sorted(counts.items())}}


def dataset():
    data = records()
    report = validate(data)
    canonical = json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",",":")).encode()
    report["dataset_sha256"] = hashlib.sha256(canonical).hexdigest()
    report["teacher_ai_used"] = False
    return data, report


if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--report",type=Path)
    a=p.parse_args()
    _,report=dataset()
    text=json.dumps(report,indent=2,ensure_ascii=False)+"\n"
    if a.report:
        with a.report.open("x",encoding="utf-8") as f: f.write(text)
    print(text,end="")
