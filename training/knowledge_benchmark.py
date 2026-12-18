"""Fixed bilingual retrieval test on short pinned project documentation summaries."""
from pathlib import Path
import tempfile
import json
from azad_knowledge import KnowledgeStore
from knowledge_seed import seed_documents

QUERIES=[
("cpu","شبکه بازگشتی چند پارامتر دارد؟"),("cpu","RNN diagnostic validation records"),
("corpus","پیکره اولیه سعدی و عطار"),("corpus","classical authors Attar held out"),
("expanded","ترنسفورمر توسعه یافته ۱۸۰ سند"),("expanded","expanded Transformer random weights"),
("instruction","دستورپذیری کپی کد و شمارش"),("instruction","instruction tuning parity counting"),
("reasoning","استدلال حسابی ماشین حساب قطعی"),("reasoning","arithmetic reasoning deterministic calculator"),
("planner","موتور تصمیم گیری ۵۲۵ نمونه"),("planner","hybrid routing classifier requests"),
("memory","ظرفیت یادداشت حافظه خصوصی"),("memory","SQLite owner scoped notes"),
("context","زمینه طولانی ۵۱۲ توکن بایتی"),("context","longer context checkpoint 512 byte tokens"),
("gateway","درگاه دسترسی نشست معتبر"),("gateway","authenticated owner session switches"),
("media","تنظیم صوتی صدای بم و زیر"),("media","browser audio playback pitch WAV"),
(None,"قیمت نفت برنت"),(None,"weather forecast Hamburg"),
(None,"پایتخت ژاپن توکیو"),(None,"photosynthesis chlorophyll"),
]
def benchmark():
    with tempfile.TemporaryDirectory() as tmp:
        store=KnowledgeStore(Path(tmp)/"knowledge.sqlite")
        mapping={}
        for d in seed_documents():
            result=store.add("test-owner",d["title"],d["url"],d["rights"],d["body"],True)
            mapping[result["id"]]=d["key"]
        rows=[]
        for expected,query in QUERIES:
            result=store.search("test-owner",query)
            keys=[mapping[m["source_id"]] for m in result["matches"]]
            rows.append({"query":query,"expected":expected,"top":keys[0] if keys else None,"top3":keys[:3]})
    answerable=[r for r in rows if r["expected"] is not None]
    unknown=[r for r in rows if r["expected"] is None]
    return {"schema":"azad-knowledge-v1","source_count":len(seed_documents()),"queries":len(rows),
            "answerable":len(answerable),"top1_correct":sum(r["top"]==r["expected"] for r in answerable),
            "top3_correct":sum(r["expected"] in r["top3"] for r in answerable),
            "no_match_tests":len(unknown),"no_match_correct":sum(r["top"] is None for r in unknown),
            "results":rows,"external_ai_used":False,"validated_for_general_knowledge":False}

if __name__=="__main__":print(json.dumps(benchmark(),ensure_ascii=False,indent=2))
