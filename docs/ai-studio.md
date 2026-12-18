# Azad AI Studio — provider activation

The separate /ai/ page uses an authenticated Supabase Edge Function (azad-ai). No provider calls occur until the site owner activates them. Guest users can adjust a local file and export WAV without sending the audio to a server. Paid or GPU features require the existing verified owner account with its existing MFA/password-only policy. No other user gets AI execution access initially.

## Cloud activation
In Supabase project Edge Functions > Secrets, set these values **in the dashboard, not in GitHub or browser JS**:
- AZAD_AI_ENABLED=true (master kill switch; leave unset until ready)
- OPENAI_API_KEY and AZAD_AI_OPENAI_MODEL: choose an available Responses API model that supports web search.
- FAL_KEY: authorized fal.ai API key. 
- AZAD_AI_JOB_SIGNING_KEY: independently generated, random secret with at least 32 characters (used for job tickets; changing it invalidates pending tickets).

The gateway supports Responses API for chat/reasoning and web search; FLUX Schnell for images; MiniMax H3 Max for individual video clips (1–15 seconds); Mureka v9.5 for songs with lyrics and a vocal preference. Video longer than a single clip still requires scene planning and a stitching pipeline. The model determines actual song/clip duration. Voice gender is a preference, not speaker identity or guaranteed language quality. Provider safeguards and account/credit restrictions remain in effect. Set provider budgets before enabling; a failed network response does not prove a generation was not submitted. Do not retry blindly.

## Independent worker (GPU server)
The GPU worker is separate from GitHub Pages and Supabase. It is not provisioned by this commit.
1. Provision a private Linux server, sufficient storage, GPU and VRAM for the selected models. Install Ollama with a chosen locally running model; install a private SearXNG instance with JSON search enabled if search is needed. Keep service ports private.
2. On that server run `python3 ops/ai-worker/server.py` (Python 3.11+). Set AZAD_AI_WORKER_TOKEN (random at least 32 chars), OLLAMA_MODEL, optionally OLLAMA_URL and SEARXNG_URL. By default the worker binds loopback on port 8080. Place it behind a TLS reverse proxy, exposing only /v1/jobs endpoints to Supabase. Use a supervisor (systemd or equivalent). The reference worker uses a bounded in-memory queue, so pending jobs disappear on process restart; durable storage/queue needs a production upgrade.
3. Independently installed local image/video/music inference adapters can be enabled by setting AZAD_IMAGE_ADAPTER, AZAD_VIDEO_ADAPTER, AZAD_MUSIC_ADAPTER (private server URLs), each accepting POST {mode,input} and returning {media:[{kind,url}]} with a browser-fetchable HTTPS media URL. These adapters and model weights are not included. Do not enable a capability until its adapter works end-to-end.
4. Supabase Secrets: AZAD_AI_WORKER_URL=https://your-own-worker-domain, AZAD_AI_WORKER_TOKEN (same as worker), AZAD_AI_SELF_MODES=chat,search (only actual tested capabilities), AZAD_AI_MAX_VIDEO_SECONDS (actual supported maximum), AZAD_AI_JOB_SIGNING_KEY and AZAD_AI_ENABLED=true.
5. The client can select the independent or cloud engine; neither falls back silently to the other. Search queries use configured search sources; results are not authoritative by default. Local media URLs must be time-limited/private where practical.

The site provides no unrestricted content guarantees; local models and providers have capability and safety constraints. Voice identity conversion for singing (rather than pitch/speed/EQ of the whole recording) requires a dedicated, consent-aware vocal model and is not included in this release.

## Testing and rollout
- Run `node --check ai/studio.js`, `node --check supabase/functions/azad-ai/index.ts`, `node --test tests/ai-gateway.test.mjs`, `python3 -m py_compile ops/ai-worker/server.py`.
- Deploy the Edge Function with gateway JWT verification disabled only because it performs its own verified authentication on every protected action and allows public status/OPTIONS. Confirm anonymous generation fails and public status exposes capabilities only, not keys.
- After setting secrets, sign in with the owner and test each engine/mode with a minimal benign request. No external provider has been charged during the implementation.
- No existing member auth settings, database tables or features are modified.
