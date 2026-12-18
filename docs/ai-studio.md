# Azad AI Studio — owner-trained from scratch
The site uses only the owner's independent inference worker. No third-party AI inference APIs or pretrained language models are configured. Supabase remains for authentication and the site gateway, not model inference.

## Training first
The starter decoder in `training/azad_model.py` has newly/randomly initialized weights, its own UTF-8 byte tokenizer, a causal attention mask, and configurable Transformer size. It uses PyTorch only as a computation library, not a model. This is a **starter training architecture**, not a trained or production-grade assistant. It must not be advertised as an advanced working AI until its actual trained checkpoint and evaluation are complete.

1. Prepare Linux, suitable RAM/storage, Docker if desired, an NVIDIA GPU and matching drivers/CUDA runtime for larger model training. Install a reviewed compatible PyTorch build (no model weights are downloaded).
2. Prepare a local dataset directory under your control. Review each document's actual training permission and provenance, and create an inventory JSON with a `documents` array. Use the preparation command below to normalize UTF-8, enforce authorizations and hashes, reject duplicate text, and keep related source groups together in a deterministic train/validation split. Do not copy private website messages or personal data without explicit authorization. No production corpus is bundled.
3. Example first experiment from repo root: `python training/train.py --corpus /private/corpus/manifest.json --output /private/checkpoints/azad-v1 --steps 1000 --device auto`. The output directory must be new. Model shape, steps and dataset must be sized and tuned for actual hardware. The script starts from random weights and records provenance, hashes, losses, and model size. It never imports external pretrained weights.
4. Evaluate on separate held-out data and controlled instruction-following, Persian-language, safety, factuality, and tool-planning benchmarks. A small raw language model cannot reliably follow instructions by default. Instruction tuning, tool orchestration and robust independent evaluation must precede activation. The serving adapter refuses an experimental checkpoint by default; do not mark it validated without real documented evidence. `AZAD_ALLOW_EXPERIMENTAL_MODEL=1` is only for private offline tests, never a public deployment.
5. The training scripts have been syntax-checked, and corpus validation is unit-tested. Full Transformer training/inference has not been run in the current development environment (PyTorch, GPU and an authorized production corpus are absent). A separate CPU diagnostic has actually run, as described below.

## Prepare a licensed corpus
For every independent source group, keep a local document or set of documents and record verified rights, source, permission, and the original file hash. An inventory entry has this shape (placeholders, not a grant of rights):

```json
{
  "documents": [
    {
      "path": "source/work.txt",
      "source": "Original source identifier or URL",
      "group": "original-work-identifier",
      "rights": "Verified license or documented permission for training",
      "authorized": true,
      "sha256": "<actual SHA-256 of source/work.txt>"
    }
  ]
}
```

Include at least two genuinely independent groups before preparing a split. Group editions, translations and related material together to reduce leakage. Review near-duplicates and personally identifying information before adding records; the importer only detects exact duplicates after normalization and does not verify legal permission or remove personal information automatically.

`python3 training/prepare_corpus.py --inventory /private/raw/inventory.json --output /private/corpus`

Use the resulting `/private/corpus/manifest.json` for Transformer training. Rights statements remain with each processed document. Store training documents locally, outside the public GitHub Pages site and repository.

## First CPU diagnostic
`OPENBLAS_NUM_THREADS=1 python3 training/smoke_cpu.py` runs a tiny recurrent network from random weights using NumPy and manually computed gradients. It does not import any pretrained model or use a network, external AI API, or human text. The 1,000 records are algorithmic patterns with separate held-out identifiers. This is a training smoke test only, not a language model quality benchmark.

The recorded 300-step run in `training/cpu-smoke-report.json` trained 13,242 parameters: mean training cross-entropy decreased from 5.551759 to 0.410474, and held-out cross-entropy from 5.552832 to 0.538843. No model checkpoint was promoted or served. This diagnostic is not the Azad Transformer, does not demonstrate Persian proficiency or instruction following, and is explicitly not production-validated.

## Serve the independently trained model
The worker stays on the owner's infrastructure. The text service uses only the trained Azad checkpoint. It does not import an external model runtime, fetch weights or call a hosted AI.

- On the server, set private worker and SearXNG secrets in `ops/ai-worker/.env` using random values; configure `AZAD_BRAIN_IMAGE` (reviewed PyTorch CUDA image digest) and `AZAD_BRAIN_CHECKPOINT_DIR` (production-evaluated local checkpoint directory). Use `docker compose config -q` then `docker compose up -d`; keep the inference service on the private network. The Compose template has not been run on actual hardware.
- The separate SearXNG engine may query ordinary internet search sources; it is not an AI model and is only contacted for explicit web search. Keep it private.
- Configure TLS reverse proxy for worker loopback port 8080. Store only private worker URL, worker token, separate signing key, tested modes in `AZAD_AI_SELF_MODES`, and the two required switches `AZAD_AI_ENABLED=true` and `AZAD_AI_TRAINED_MODEL_READY=true` (only after the owner-trained model's evaluation) in Supabase Secrets. Leave the switch disabled until end-to-end authentication, inference and quality testing are successful.
- No paid inference API keys, remote models or automatic fallbacks are supported. Any owner-configured private media adapters require their own locally trained weights and provenance.

## Image, video, music, voice, and autonomous planning
These are separate model families. They require authorized task-specific datasets, distinct architectures, training runs, output storage, and sufficient compute. The existing studio interface and private adapter contract remain, but these models have not been trained. To build true autonomy, train the language model for instruction following and constrained planning, validate it can choose only existing local tools and report failures, and then add the planner/executor. A powerful model from scratch is a major research and engineering undertaking; do not confuse a running training program with a production multimodal AI. Model quality, safety requirements, time and compute remain finite.

## Validation
`python3 tests/ai-training-corpus.test.py` checks authorized corpus loading, checksums, split separation and path boundaries. `python3 tests/ai-worker-network.test.py` verifies that public inference endpoints and redirects are rejected. `node --test tests/ai-gateway.test.mjs` verifies authorization and local-only gateway behavior. `python3 tests/ai-corpus-preparation.test.py` checks source authorization, provenance, duplicates, group isolation, and path boundaries. `OPENBLAS_NUM_THREADS=1 python3 tests/ai-cpu-smoke.test.py` checks numerical gradients and that a short training run reduces held-out loss. No public model activation takes place in these tests.
