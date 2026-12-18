# Azad AI Studio — fully self-hosted inference

The published /ai/ page uses an authenticated Supabase Edge Function as a gateway to the **owner-operated inference worker only**. Third-party AI inference routes have been removed from the page and server. Old provider secrets, if any exist, are ignored. Supabase still handles website authentication and the gateway; it does not perform model inference. Website and worker access remain governed by the existing owner/MFA policy. The local browser audio tool remains available without upload.

## What's included
- A dedicated site interface for chat, intelligent search, images, video, songs, and local audio processing.
- An authenticated, server-only integration and signed asynchronous job tickets. No paid inference API integration or automatic cloud fallback.
- A Python worker for local Ollama chat, optional SearXNG search, and administrator-configured private media inference adapters. The worker refuses public inference-service IPs and redirects.
- Docker Compose template for local text inference and search. No actual GPU server, weights, media adapter installations, or long-video stitching pipeline are provisioned by this commit.
- Qwen3 8B is the initial **suggested** local language-model starting point, not a bespoke model trained from scratch. The owner can replace it with a suitable licensed local model. Larger models and media generation depend on hardware.

## Install on your GPU server (NVIDIA, Docker Compose v2)
1. Prepare Linux, NVIDIA drivers and NVIDIA Container Toolkit, Docker, and Docker Compose. Review and pin the container images by digest before production. Pulling software/model weights during installation is not an external inference API.
2. On the server, clone this repository. Open `ops/ai-worker`, copy `.env.example` to `.env`, and generate two independent random values (for example via `openssl rand -hex 32`). Never commit the .env file. Use one as the worker token and the other for SearXNG.
3. Run `docker compose config -q` then `docker compose up -d`. Run `docker compose exec ollama ollama pull qwen3:8b` (or your chosen local model). Keep the model on the persistent volume; no cloud model is used. Confirm local inference (not cloud), and check the available model actually fits the GPU. The search service uses ordinary internet search sources; it does not call an AI API. Do not expose the Ollama or SearXNG services publicly. For stronger inference isolation, pre-download weights and disconnect the Ollama container from the model_download network after provisioning; leave the search service network up if web search is required.
4. Put the worker loopback port 8080 behind a TLS reverse proxy limited to the intended API paths. Confirm the network/firewall configuration, then verify the protected worker and its generated outputs from the server. Do not publish a plaintext or unauthenticated inference endpoint.
5. The Supabase project Edge Functions Secrets page needs: `AZAD_AI_WORKER_URL=https://your-own-worker-domain`, `AZAD_AI_WORKER_TOKEN` (same value as worker), `AZAD_AI_JOB_SIGNING_KEY` (another, separate random secret of at least 32 characters), `AZAD_AI_SELF_MODES=chat,search` (only after smoke testing those services), `AZAD_AI_MAX_VIDEO_SECONDS` (actual supported maximum once video is installed), and finally `AZAD_AI_ENABLED=true`. No provider API keys are needed. Do not share secrets in chat. First sign in as owner and verify each configured mode.
6. Keep the master switch off until tests pass. The reference worker uses a bounded in-memory queue; durable job recovery needs a later production upgrade.

## Local media capabilities
Independently installed and licensed image/video/music inference adapters can be enabled by configuring private `AZAD_IMAGE_ADAPTER`, `AZAD_VIDEO_ADAPTER`, or `AZAD_MUSIC_ADAPTER` server URLs on the worker, accepting POST {mode,input}, returning {media:[{kind,url}]} with a browser-fetchable HTTPS media URL from owner-controlled infrastructure. Never proxy to an external AI provider. A compatible workflow, model weights, output storage, and GPU capacity must be installed and end-to-end tested first. Do not list capabilities in AZAD_AI_SELF_MODES until confirmed live. Voice identity conversion for singing (rather than pitch/speed/EQ of the whole recording) requires a dedicated, consent-aware vocal model and is not included in this release.

The system does not promise every possible output or unlimited length. Model quality, compute, VRAM, storage, safe handling, permissions, and available time are real constraints. No changes were made to bypass model safeguards.

## Test and release
- Run `node --check ai/studio.js`; `node --check supabase/functions/azad-ai/index.ts`; `node --test tests/ai-gateway.test.mjs`; `python3 -m py_compile ops/ai-worker/server.py`.
- Tests verify the cloud engine is absent and rejected even if obsolete provider secrets are present, that only the owner can submit jobs, and that signed polling works.
- Integration, model, and GPU tests must be performed on the actual provisioned server. Compose is a deployment template, not proof of running hardware.
- Do not modify existing website databases, login, or other sections.
