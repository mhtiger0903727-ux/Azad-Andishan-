"""Train Azad's own text model from fresh random weights; no checkpoints are imported."""
import argparse
import hashlib
import json
from pathlib import Path
import torch
from torch.nn import functional as F
from azad_model import AzadModel, ModelConfig, VOCAB_SIZE, encode
from corpus import load_corpus


def batch(stream, cfg, batch_size, device, generator):
    i = torch.randint(0, len(stream) - cfg.context, (batch_size,), generator=generator)
    offsets = i[:, None] + torch.arange(cfg.context + 1)[None, :]
    tokens = stream[offsets].to(device)
    return tokens[:, :-1], tokens[:, 1:]


def loss_for(model, data, cfg, batch_size, device, generator):
    x, y = batch(data, cfg, batch_size, device, generator)
    return F.cross_entropy(model(x).reshape(-1, VOCAB_SIZE), y.reshape(-1))


def checkpoint_hash(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--corpus", required=True, help="Local authorized corpus manifest JSON")
    parser.add_argument("--output", required=True, help="New empty output directory (must not already exist)")
    parser.add_argument("--steps", type=int, default=1000)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--context", type=int, default=256)
    parser.add_argument("--width", type=int, default=192)
    parser.add_argument("--heads", type=int, default=6)
    parser.add_argument("--layers", type=int, default=4)
    parser.add_argument("--device", default="auto", choices=["auto","cpu","cuda"])
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    if args.steps < 1 or args.batch_size < 1:
        parser.error("Steps and batch size must be positive")
    cfg = ModelConfig(context=args.context, width=args.width, heads=args.heads, layers=args.layers)
    cfg.validate()
    documents, corpus_digest = load_corpus(args.corpus)
    streams = {k: torch.tensor([v for doc in docs for v in encode(doc)], dtype=torch.long) for k, docs in documents.items()}
    if any(len(s) <= cfg.context for s in streams.values()):
        parser.error("Both splits need more tokens than context length")
    device = "cuda" if args.device == "auto" and torch.cuda.is_available() else ("cpu" if args.device == "auto" else args.device)
    if device == "cuda" and not torch.cuda.is_available():
        parser.error("CUDA is unavailable")
    torch.manual_seed(args.seed)
    train_rng = torch.Generator().manual_seed(args.seed + 1)
    eval_rng = torch.Generator().manual_seed(args.seed + 2)
    model = AzadModel(cfg).to(device)  # Random initialization only.
    optimizer = torch.optim.AdamW(model.parameters(), lr=3e-4)
    model.train()
    for step in range(1, args.steps + 1):
        optimizer.zero_grad(set_to_none=True)
        loss = loss_for(model, streams["train"], cfg, args.batch_size, device, train_rng)
        if not torch.isfinite(loss):
            raise RuntimeError("Training loss is not finite")
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        if step == 1 or step % 100 == 0 or step == args.steps:
            model.eval()
            with torch.no_grad():
                val = loss_for(model, streams["validation"], cfg, args.batch_size, device, eval_rng)
            print(json.dumps({"step": step, "train_loss": loss.item(), "validation_loss": val.item()}), flush=True)
            model.train()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=False)
    checkpoint = output / "azad-text.pt"
    torch.save({"config": cfg.as_dict(), "state_dict": model.state_dict()}, checkpoint)
    metadata = {
        "architecture": "azad-decoder-v1",
        "initialization": "random",
        "tokenizer": "azad-utf8-byte-v1",
        "training_steps": args.steps,
        "parameter_count": sum(p.numel() for p in model.parameters()),
        "training_tokens": len(streams["train"]),
        "validation_tokens": len(streams["validation"]),
        "corpus_manifest_sha256": corpus_digest,
        "checkpoint_sha256": checkpoint_hash(checkpoint),
        "validated_for_production": False
    }
    (output / "azad-text.manifest.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print("Saved randomly initialized, locally trained checkpoint; production evaluation is still required.")


if __name__ == "__main__":
    main()
