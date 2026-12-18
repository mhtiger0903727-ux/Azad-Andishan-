"""CPU-only neural training diagnostic. Synthetic patterns, no pretrained weights.

This tiny recurrent byte predictor is NOT the Transformer or a deployable AI.
It tests the ability to initialize, train and evaluate locally without PyTorch.
"""
import argparse
import json
import os
from pathlib import Path
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")
import numpy as np

VOCAB = 258


def fixture(digits):
    # Deterministic algorithmic sequences. Disjoint identifiers in two splits.
    return [[256, *f"n={n:04d}; parity={n % 2};\n".encode(), 257] for n in digits]


def arrays(documents):
    return np.array([d[:-1] for d in documents], dtype=np.int64), np.array([d[1:] for d in documents], dtype=np.int64)


def initialize(rng, width):
    return {
        "embedding": rng.normal(0, .05, (VOCAB, width)),
        "recurrent": rng.normal(0, .05, (width, width)),
        "hidden_bias": np.zeros(width),
        "output": rng.normal(0, .05, (width, VOCAB)),
        "output_bias": np.zeros(VOCAB),
    }


def loss_and_grad(p, x, y, gradients=False):
    batch, length = x.shape
    hidden = [np.zeros((batch, p["recurrent"].shape[0]))]
    probs = []
    loss = 0.
    rows = np.arange(batch)
    for t in range(length):
        h = np.tanh(p["embedding"][x[:, t]] + hidden[-1] @ p["recurrent"] + p["hidden_bias"])
        logits = h @ p["output"] + p["output_bias"]
        logits -= logits.max(axis=1, keepdims=True)
        e = np.exp(logits)
        q = e / e.sum(axis=1, keepdims=True)
        loss -= np.log(np.maximum(q[rows, y[:, t]], 1e-300)).sum()
        probs.append(q)
        hidden.append(h)
    loss /= batch * length
    if not gradients:
        return float(loss), None
    g = {k: np.zeros_like(v) for k, v in p.items()}
    dh_next = np.zeros_like(hidden[-1])
    for t in reversed(range(length)):
        dq = probs[t].copy()
        dq[rows, y[:, t]] -= 1
        dq /= batch * length
        g["output"] += hidden[t+1].T @ dq
        g["output_bias"] += dq.sum(axis=0)
        dh = (dq @ p["output"].T + dh_next) * (1 - hidden[t+1] ** 2)
        np.add.at(g["embedding"], x[:, t], dh)
        g["hidden_bias"] += dh.sum(axis=0)
        g["recurrent"] += hidden[t].T @ dh
        dh_next = dh @ p["recurrent"].T
    return float(loss), g


def run(steps=300, seed=42, width=24, batch_size=16):
    if min(steps, width, batch_size) < 1:
        raise ValueError("Training arguments must be positive")
    rng = np.random.default_rng(seed)
    train_x, train_y = arrays(fixture(n for n in range(1000) if n % 5))
    val_x, val_y = arrays(fixture(range(0, 1000, 5)))
    p = initialize(rng, width)
    initial_train, _ = loss_and_grad(p, train_x, train_y)
    initial_val, _ = loss_and_grad(p, val_x, val_y)
    m = {k: np.zeros_like(v) for k, v in p.items()}
    v = {k: np.zeros_like(value) for k, value in p.items()}
    for step in range(1, steps + 1):
        ids = rng.integers(len(train_x), size=batch_size)
        loss, grad = loss_and_grad(p, train_x[ids], train_y[ids], True)
        if not np.isfinite(loss) or not all(np.isfinite(g).all() for g in grad.values()):
            raise RuntimeError("Non-finite training loss or gradient")
        for k, g in grad.items():
            m[k] = .9 * m[k] + .1 * g
            v[k] = .999 * v[k] + .001 * g * g
            p[k] -= .01 * (m[k] / (1 - .9 ** step)) / (np.sqrt(v[k] / (1 - .999 ** step)) + 1e-8)
    final_train, _ = loss_and_grad(p, train_x, train_y)
    final_val, _ = loss_and_grad(p, val_x, val_y)
    return {
        "architecture": "azad-cpu-rnn-diagnostic-v1", "initialization": "random",
        "dataset": "algorithmic-synthetic-patterns-only", "seed": seed,
        "parameter_count": sum(a.size for a in p.values()),
        "training_steps": steps, "batch_size": batch_size, "hidden_width": width,
        "training_records": len(train_x), "validation_records": len(val_x),
        "initial_train_loss": round(initial_train, 6), "final_train_loss": round(final_train, 6),
        "initial_validation_loss": round(initial_val, 6), "final_validation_loss": round(final_val, 6),
        "loss_unit": "mean cross-entropy, natural logarithms",
        "diagnostic_passed": bool(np.isfinite(final_val) and final_val < initial_val),
        "validated_for_production": False,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--steps", type=int, default=300)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    report = run(steps=args.steps, seed=args.seed)
    text = json.dumps(report, indent=2)
    if args.report:
        with args.report.open("x", encoding="utf-8") as f:
            f.write(text + "\n")
    print(text)
    if not report["diagnostic_passed"]:
        raise SystemExit(1)
