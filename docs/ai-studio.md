# Azad AI Studio — owner-trained from scratch
The site uses only the owner's independent inference worker. No third-party AI inference APIs or pretrained language models are configured. Supabase remains for authentication and the site gateway, not model inference.

## Training first
The starter decoder in `training/azad_model.py` has newly/randomly initialized weights, its own UTF-8 byte tokenizer, a causal attention mask, and configurable Transformer size. It uses PyTorch only as a computation library, not a model. This is a **starter training architecture**, not a trained or production-grade assistant. It must not be advertised as an advanced working AI until its actual trained checkpoint and evaluation are complete.

1. Prepare Linux, suitable RAM/storage, Docker if desired, an NVIDIA GPU and matching drivers/CUDA runtime for larger model training. Install a reviewed compatible PyTorch build (no model weights are downloaded).
2. Prepare a local dataset directory under your control. Review each document's actual training permission and provenance, and create an inventory JSON with a `documents` array. Use the preparation command below to normalize UTF-8, enforce authorizations and hashes, reject duplicate text, and keep related source groups together in a deterministic train/validation split. Do not copy private website messages or personal data without explicit authorization. No production corpus is bundled.
3. Example first experiment from repo root: `python training/train.py --corpus /private/corpus/manifest.json --output /private/checkpoints/azad-v1 --steps 1000 --device auto`. The output directory must be new. Model shape, steps and dataset must be sized and tuned for actual hardware. The script starts from random weights and records provenance, hashes, losses, and model size. It never imports external pretrained weights.
4. Evaluate on separate held-out data and controlled instruction-following, Persian-language, safety, factuality, and tool-planning benchmarks. A small raw language model cannot reliably follow instructions by default. Instruction tuning, tool orchestration and robust independent evaluation must precede activation. The serving adapter refuses an experimental checkpoint by default; do not mark it validated without real documented evidence. `AZAD_ALLOW_EXPERIMENTAL_MODEL=1` is only for private offline tests, never a public deployment.
5. The training scripts have been syntax-checked, and corpus validation is unit-tested. Full Transformer training/inference has not been run in the current development environment (PyTorch, GPU and an authorized production corpus are absent). A separate CPU diagnostic has actually run, as described below. A pinned bilingual corpus and bounded CPU Transformer experiment subsequently completed successfully on a standard GitHub Actions CPU runner. See the measured result below; no production checkpoint is approved.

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

## Reviewed bilingual seed experiment

`training/seed-sources.json` pins 27 UTF-8 source files to exact Git commits and blob fingerprints. `training/build_seed_corpus.py` checks original byte lengths and Git object hashes, preserves original SHA-256 and source credit, removes Gutenberg distribution headers/footers, caps English excerpts, normalizes whitespace, and rejects duplicate prepared texts and author overlap across splits. The documented `training/seed-corpus-report.json` was produced by processing the actual pinned source files offline after retrieving them from their GitHub repositories. The texts are not committed.

- **Persian:** classical poetry of Saadi and Ferdowsi for training, Attar for validation. Dataset collected and prepared by Mohammadreza Mohammadi ([source](https://github.com/mohammadreza-mohammadi94/Persian-Poem-Dataset)), compilation licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original classical poetry is public-domain work. Changes: selected excerpts and normalized Unicode/whitespace.
- **English:** Jane Austen's *Pride and Prejudice* ([Project Gutenberg #1342](https://www.gutenberg.org/ebooks/1342)) and Lewis Carroll's *Alice's Adventures in Wonderland* ([#11](https://www.gutenberg.org/ebooks/11)) for training; Arthur Conan Doyle's *The Adventures of Sherlock Holmes* ([#1661](https://www.gutenberg.org/ebooks/1661)) for validation. Original texts are public-domain literature; source snapshots are from GITenberg. Changes: removed distribution header/footer, excerpt caps, Unicode/whitespace normalization. The exact source repository and revision are in the catalog.
- 18 training and 9 validation documents; 77,041 training and 26,530 validation UTF-8 byte tokens (includes BOS/EOS). These are **not** word counts. The small classical literature corpus is not a suitable production dataset for modern language, conversation, reasoning, or safety.

Build on controlled infrastructure (use `--fetch` only if you do not already have the pinned raw files):
```sh
python3 training/build_seed_corpus.py --cache /private/azad-raw --output /private/azad-seed --fetch
python3 training/train.py --corpus /private/azad-seed/manifest.json --output /private/checkpoints/azad-bilingual-experiment --device cpu --cpu-threads 2 --steps 300 --context 64 --width 64 --heads 4 --layers 2 --batch-size 8 --learning-rate 0.001 --eval-batches 12
```
The bounded GitHub Actions workflow uses a standard public-repository CPU runner as temporary compute only (no external AI inference, no pretrained weights). It checks corpus reproducibility, trains the existing Azad Transformer, measures the same held-out windows before and after training (including each language), checks causal masking and the experimental checkpoint gate. Runner-local files are temporary; no model weights, training text, or private credentials are uploaded to the public repository. No production deployment is triggered by the experiment.

**Measured result:** [GitHub Actions run 50280527584](https://github.com/mhtiger0903727-ux/Azad-Andishan-/actions/runs/50280527584) completed successfully. The existing Azad Transformer trained for 300 steps from random weights (137,216 parameters). Measured fixed-window mean cross-entropy decreased from 5.752622 to 2.375631 overall, from 5.796263 to 1.696909 on Persian validation, and from 5.699706 to 2.727386 on English validation. These are byte-level held-out losses, **not** task success percentages or evidence of advanced reasoning. The causal-mask check, checkpoint loading in isolated experimental mode, and production-denial check passed. The full machine-readable measurement is in `training/bilingual-transformer-report.json`. Checkpoint weights were confined to the temporary runner, not retained as a public artifact or deployed. A private retained checkpoint and appropriately scaled, broader data remain necessary.

## Expanded bilingual checkpoint experiment

`training/expanded-sources.json` pins a larger classical-language research collection: 180 source documents (Persian authors Saadi, Ferdowsi, Nizami, Jami, and Beyhaqi in training; Attar and Naser Khosrow in validation; the independent English book groups above). The same author groups stay disjoint, source checksums are required, and English excerpts are capped at 128,000 UTF-8 bytes per book. Data provenance and credits are recorded in every catalog entry. For the Persian compilation, credit Mohammadreza Mohammadi ([source](https://github.com/mohammadreza-mohammadi94/Persian-Poem-Dataset)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); selections and normalization are changes. No corpus text is committed.

The expanded workflow trains a larger randomly initialized Azad Transformer (width 128, three layers, context 96, 600 steps). It uses the standard public-repository CPU runner as temporary compute, not a hosted AI model. The same held-out-window checks and production-denial checks are applied. The model is still an experimental byte-level text predictor, not an instruction-following assistant.

For recovery, the workflow encrypts only the trained weights and checkpoint manifest using CMS authenticated AES-256-GCM and the public recipient certificate in `training/checkpoint-recipient.pem`; the matching private key is deliberately excluded from the repository. Only the encrypted ciphertext is retained as a short-lived Actions artifact. The checkpoint must be decrypted locally with the matching private key, and its SHA-256 verified against the manifest before private use. No plaintext weights or private corpus are uploaded to the public repository or public artifact; no website activation occurs.

**Measured result:** [GitHub Actions run 50281583796](https://github.com/mhtiger0903727-ux/Azad-Andishan-/actions/runs/50281583796) successfully prepared 180 documents, 809,473 training and 253,553 validation byte tokens. The 673,408-parameter Transformer trained from scratch for 600 steps. Mean held-out byte cross-entropy decreased from 5.729813 to 2.066451 overall, from 5.733048 to 1.616132 in Persian, and from 5.710150 to 2.678478 in English. These are development-set losses, not a production capability score or an apples-to-apples comparison to the smaller corpus. Both languages passed the fixed-window loss check, and causal masking, experimental loading, and production-denial checks passed. See `training/expanded-transformer-report.json`. The encrypted artifact was retrieved, authenticated/decrypted privately, and the recovered weights' SHA-256 matched the logged checkpoint manifest. A private owner copy was saved outside this public repository; no model serving was enabled.

`training/recover_checkpoint.py` restores a ciphertext with the matching owner key, validates archive entries and SHA-256, and preserves the experimental-only marker. It does not execute the checkpoint or load pickle data. Keep the key and plaintext package private. `python3 tests/ai-expanded-corpus.test.py` checks the expanded source catalog, grouping, checksum enforcement, archive path safety and production flag.

## Procedural bilingual instruction experiment

The next experiment moves from byte prediction toward constrained instruction following using `training/instruction_data.py`. The 1,772 bilingual examples cover parity, integer comparison, small addition, short-code copying and counting. Every answer is directly computed from a deterministic rule; no teacher model, external inference service or private user messages are used. Semantic inputs are split by a fixed digest before rendering both languages: 1,272 train, 262 validation, 238 test examples. Exact prompt duplication and cross-language leakage are rejected. This tests narrow procedural patterns, not general reasoning or natural conversation.

The experiment recreates the reviewed 673,408-parameter Azad base from random weights on the same pinned corpus and then fine-tunes it on answer tokens only (prompt and padding targets masked). This avoids sending the owner's previously saved private weights or recovery key to public CI. The actual newly produced parent checksum is recorded in the tuned checkpoint. The unchanged, held-out test is scored by exact UTF-8 output and EOS termination before and after the fixed 1,200-step instruction run. Results are reported by task and language; a low or failed score must not be hidden. The same experimental-only serving gate is verified. Only authenticated encrypted checkpoint material leaves temporary compute, and no production website activation occurs.

**Measured result:** [GitHub Actions run 50282958510](https://github.com/mhtiger0903727-ux/Azad-Andishan-/actions/runs/50282958510) completed successfully. The regenerated base was trained with the same pinned corpus and configuration, and the actual parent checksum (not assumed identical to the earlier saved checkpoint) was recorded. After 1,200 supervised steps, held-out answer-only validation cross-entropy decreased from 8.946884 to 0.297824 and exact-match with EOS on the fixed 238-example test improved from 0/238 to 187/238 (78.57%). Persian: 94/119; English: 93/119. Per task: parity 15/16, comparison 59/66, addition 21/64, copy 72/72, count 20/20. Addition is still weak. Prompts are procedural, fixed-template examples on a small task domain; these measurements do not establish open-ended comprehension, reasoning, safety or general chat quality. No external teacher was used. The authenticated encrypted checkpoint was recovered privately, its SHA-256 verified against the logged manifest, and an owner copy saved outside the public repository. All 238 responses ended with EOS in the final test. See `training/instruction-transformer-report.json`. The public gateway stays disabled.

## Independent local arithmetic and expanded reasoning experiment

`training/local_reasoning.py` is an owner-programmed arithmetic component, not a second neural model. It uses a bounded parser and exact rational-number arithmetic (no eval, external API, network, or imported AI). It accepts explicit Persian/English arithmetic, parentheses, comparisons and parity, normalizes Persian/Arabic digits, and rejects arbitrary code, malformed expressions, and resource-heavy calculations. The private text server can use this deterministic engine only when the trusted worker explicitly enables it for chat; the worker distinguishes its provenance from owner-trained neural output and does not accept it as a search result. Both the model load gate and public production authorization remain unchanged.

`training/reasoning_data.py` generates 2,720 bilingual records (1,964 training, 368 validation, 388 test) from independently calculated integer arithmetic rules. The seven task groups are wider addition, subtraction, multiplication, exact integer division, precedence, parenthesized multi-step expressions, and expression comparison. A deterministic split separates semantic input groups before rendering their two languages, and original instruction prompts are excluded. The deterministic solver's local benchmark was executed against all 388 test records: 388 correct. This is a result for the **programmed calculator**, not neural reasoning accuracy or general mathematics.

The CPU workflow recreates the reviewed random-initialized base and instruction training with the same recipes rather than publishing the previous private checkpoint/key. Then it trains 1,600 additional steps using new reasoning records plus a 25% replay of prior *training-only* records. The unchanged reasoning test is measured before and after independently of the local solver; prior instruction test scores are also measured to reveal possible forgetting. Only encrypted weight artifacts leave the runner, and no public activation occurs. Check the workflow/report for the actual neural-model results, not just the solver benchmark.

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
