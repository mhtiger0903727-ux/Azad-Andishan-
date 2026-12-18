"""A small, randomly initialized, decoder-only language model.
No pretrained weights, tokenizer, remote model endpoint, or download is used.
"""
from dataclasses import dataclass, asdict
import torch
from torch import nn
from torch.nn import functional as F

VOCAB_SIZE = 258
BOS = 256
EOS = 257


@dataclass(frozen=True)
class ModelConfig:
    context: int = 256
    width: int = 192
    heads: int = 6
    layers: int = 4
    dropout: float = 0.1

    def validate(self):
        if not (16 <= self.context <= 4096 and 32 <= self.width <= 4096 and 1 <= self.heads <= 64
                and 1 <= self.layers <= 64 and self.width % self.heads == 0 and 0 <= self.dropout < 1):
            raise ValueError("Invalid architecture")

    def as_dict(self):
        return asdict(self)


def encode(text):
    return [BOS, *text.encode("utf-8"), EOS]


def decode(ids):
    return bytes(i for i in ids if 0 <= i < 256).decode("utf-8", errors="replace")


class AzadModel(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        cfg.validate()
        self.cfg = cfg
        self.embedding = nn.Embedding(VOCAB_SIZE, cfg.width)
        self.position = nn.Embedding(cfg.context, cfg.width)
        layer = nn.TransformerEncoderLayer(
            d_model=cfg.width, nhead=cfg.heads, dim_feedforward=4 * cfg.width,
            dropout=cfg.dropout, activation="gelu", batch_first=True, norm_first=True
        )
        self.transformer = nn.TransformerEncoder(layer, cfg.layers, enable_nested_tensor=False)
        self.norm = nn.LayerNorm(cfg.width)
        self.output = nn.Linear(cfg.width, VOCAB_SIZE, bias=False)

    def forward(self, tokens):
        n = tokens.shape[1]
        if n > self.cfg.context:
            raise ValueError("Context exceeded")
        pos = torch.arange(n, device=tokens.device)
        features = self.embedding(tokens) + self.position(pos)[None, :, :]
        mask = torch.triu(torch.ones(n, n, dtype=torch.bool, device=tokens.device), diagonal=1)
        return self.output(self.norm(self.transformer(features, mask=mask)))

    @torch.inference_mode()
    def generate(self, prompt, max_new_tokens=128, temperature=0.8):
        if not 1 <= max_new_tokens <= 2048 or not 0.1 <= temperature <= 2:
            raise ValueError("Invalid sampling parameters")
        dev = next(self.parameters()).device
        input_ids = torch.tensor([BOS, *prompt.encode("utf-8")], device=dev, dtype=torch.long)[None, :]
        generated = []
        self.eval()
        for _ in range(max_new_tokens):
            logits = self(input_ids[:, -self.cfg.context:])[:, -1, :] / temperature
            logits[:, BOS] = float("-inf")
            nt = torch.multinomial(F.softmax(logits, dim=-1), num_samples=1)
            token = nt.item()
            if token == EOS:
                break
            generated.append(token)
            input_ids = torch.cat((input_ids, nt), dim=1)
        return decode(generated)
