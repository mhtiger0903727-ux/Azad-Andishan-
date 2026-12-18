"""Private serving adapter for only locally trained Azad text checkpoints."""
import argparse
import hashlib
import json
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import threading
import torch
from azad_model import AzadModel, ModelConfig
from local_reasoning import solve_prompt
from azad_memory import format_memory_prompt

LOCK = threading.Lock()


def load_checkpoint(checkpoint_dir, device):
    root = Path(checkpoint_dir)
    manifest = json.loads((root / "azad-text.manifest.json").read_text(encoding="utf-8"))
    checkpoint = root / "azad-text.pt"
    with checkpoint.open("rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()
    if (manifest.get("architecture") != "azad-decoder-v1" or manifest.get("initialization") != "random"
            or manifest.get("tokenizer") != "azad-utf8-byte-v1" or digest != manifest.get("checkpoint_sha256")
            or not isinstance(manifest.get("training_steps"), int) or manifest["training_steps"] < 1):
        raise ValueError("Invalid Azad checkpoint or provenance")
    if manifest.get("validated_for_production") is not True and os.environ.get("AZAD_ALLOW_EXPERIMENTAL_MODEL") != "1":
        raise RuntimeError("Checkpoint is experimental; production evaluation has not been passed")
    raw = torch.load(checkpoint, map_location=device, weights_only=True)
    model = AzadModel(ModelConfig(**raw["config"])).to(device)
    model.load_state_dict(raw["state_dict"], strict=True)
    model.eval()
    return model


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        return

    def send_json(self, status, value):
        raw = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self):
        if self.path != "/v1/infer":
            return self.send_json(404, {"error":"Not found"})
        try:
            n = int(self.headers.get("Content-Length","0"))
            if not 0 < n <= 200000:
                raise ValueError()
            body = json.loads(self.rfile.read(n))
            prompt, context = body["prompt"], body.get("context","")
            if not isinstance(prompt,str) or not 1 <= len(prompt) <= 8000 or not isinstance(context,str) or len(context) > 16000:
                raise ValueError()
            full_prompt,included=format_memory_prompt(context,prompt,body.get("memory_records",[]),self.server.model.cfg.context)
        except (ValueError, KeyError, TypeError):
            return self.send_json(400, {"error":"Invalid request"})
        try:
            # Only the trusted worker enables this for direct chat, never search.
            # The server still loads and verifies its owner-trained checkpoint first.
            if body.get("allow_local_reasoning") is True:
                solved = solve_prompt(prompt)
                if solved is not None:
                    return self.send_json(200, {**solved,"memory_context_included":0})
            with LOCK:
                text = self.server.model.generate(full_prompt, max_new_tokens=512)
            return self.send_json(200, {"text":text,"memory_context_included":included,"provenance":{"architecture":"azad-decoder-v1","initialization":"random","origin":"owner-trained"}})
        except Exception:
            return self.send_json(500, {"error":"Local inference failed"})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint-dir",required=True)
    parser.add_argument("--host",default="127.0.0.1")
    parser.add_argument("--port",type=int,default=8090)
    parser.add_argument("--device",choices=["auto","cpu","cuda"],default="auto")
    args = parser.parse_args()
    device = "cuda" if args.device == "auto" and torch.cuda.is_available() else ("cpu" if args.device == "auto" else args.device)
    model = load_checkpoint(args.checkpoint_dir,device)
    server = ThreadingHTTPServer((args.host,args.port),Handler)
    server.model = model
    server.serve_forever()


if __name__ == "__main__":
    main()
