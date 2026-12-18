"""Reproducible, source-grounded, owner-scoped knowledge with no network or AI."""
import importlib.util
import hashlib
from http.client import HTTPConnection
import json
import os
from pathlib import Path
import tempfile
from threading import Thread
import sys
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"training"))
from azad_knowledge import KnowledgeStore,MAX_DOCUMENTS,MAX_BODY,spans
from knowledge_seed import seed_documents
from knowledge_benchmark import benchmark
spec=importlib.util.spec_from_file_location("knowledge_worker",ROOT/"ops/ai-worker/server.py")
worker=importlib.util.module_from_spec(spec);spec.loader.exec_module(worker)

class KnowledgeTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)/"private"/"knowledge.sqlite"
        self.store=KnowledgeStore(self.path)
    def tearDown(self):self.temp.cleanup()
    def add(self,body,owner="a",url="https://example.test/a",confirmed=True):
        return self.store.add(owner,"source",url,"owner-authorized test",body,confirmed)
    def test_fixed_benchmark(self):
        actual=benchmark()
        self.assertEqual(actual,json.loads((ROOT/"training/knowledge-report.json").read_text()))
        self.assertEqual((actual["top1_correct"],actual["no_match_correct"]),(20,4))
    def test_owner_scope_and_persistence(self):
        doc=self.add("گزارش خصوصی فیروزه")
        store=KnowledgeStore(self.path)
        self.assertEqual(store.list("a")["records"][0]["id"],doc["id"])
        self.assertEqual(store.list("b")["records"],[])
        self.assertIsNone(store.get("b",doc["id"]))
        self.assertEqual(store.get("a",doc["id"])["body"],"گزارش خصوصی فیروزه")
        self.assertEqual(store.search("b","فیروزه")["status"],"no_match")
        self.assertEqual(store.delete("b",doc["id"]),0)
        self.assertEqual(os.stat(self.path).st_mode&0o777,0o600)
        with self.assertRaises(ValueError):store.list("a' OR 1=1 --")
    def test_exact_persian_source_and_unicode_offsets(self):
        body=("یادداشت عمومی پروژه. "*40)+"\nمتن: رنگ فيروزه‌ای، مقدار ۵۱۲ و ایموجی 🚀.\n"+("عبارت آزمایش. "*60)
        body=body.strip()
        result=self.add(body)
        matches=self.store.search("a","فیروزه 512")["matches"]
        self.assertTrue(matches)
        for m in matches:
            self.assertEqual(m["excerpt"],body[m["start"]:m["end"]])
            self.assertEqual(m["sha256"],hashlib.sha256(body.encode()).hexdigest())
            self.assertEqual(m["source_id"],result["id"])
            self.assertLessEqual(len(m["excerpt"]),700)
            self.assertIn("512",m["matched_terms"])
    def test_review_authorization_duplicates_and_bounds(self):
        with self.assertRaises(ValueError):self.add("content",confirmed=False)
        self.add("verified content")
        for body,url in [("verified content","https://example.test/other"),("new content","https://example.test/a"),("text","file:///etc/passwd"),("text","https://user:pass@example.test"),("text","https://example.test\\@evil.test"),("x"* (MAX_BODY+1),"https://example.test/a2")]:
            with self.assertRaises(ValueError):self.add(body,url=url)
        self.assertEqual(len(self.store.list("a")["records"]),1)
    def test_multi_source_and_no_match(self):
        self.add("weather observations temperature",url="https://example.test/weather")
        self.add("wind observations forecast",url="https://example.test/wind")
        r=self.store.search("a","temperature wind")
        self.assertEqual(r["source_count"],2)
        self.assertEqual(len(r["matches"]),2)
        self.assertEqual(self.store.search("a","chlorophyll"),{"status":"no_match","matches":[],"source_count":0})
        self.assertEqual(self.store.search("a","what is the")["status"],"no_match")
    def test_delete_removes_index_and_does_not_cross_owner(self):
        doc=self.add("unusual lexicalkey")
        self.add("unusual lexicalkey",owner="b")
        self.assertEqual(self.store.delete("a",doc["id"]),1)
        self.assertEqual(self.store.search("a","lexicalkey")["matches"],[])
        self.assertEqual(self.store.search("b","lexicalkey")["source_count"],1)
        with self.store.db() as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM postings WHERE owner='a'").fetchone()[0],0)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM passages WHERE owner='a'").fetchone()[0],0)
    def test_capacity_pagination_and_no_silent_eviction(self):
        for i in range(MAX_DOCUMENTS):self.add(f"source content {i}",url=f"https://example.test/{i}")
        with self.assertRaises(ValueError):self.add("extra source",url="https://example.test/extra")
        records=[];offset=0
        while offset is not None:
            r=self.store.list("a",offset);records+=r["records"];offset=r["next_offset"]
        self.assertEqual(len(records),MAX_DOCUMENTS)
    def test_full_source_analysis_conflict_scope_offsets_and_delete(self):
        a=self.add("سرآغاز 🚀\nواقعیت | بودجه | ۱۲\nواقعیت | هزینه | ۵",url="https://example.test/a")
        b=self.add("report\nfact | بودجه | 12",url="https://example.test/b")
        self.add("fact | بودجه | 77",owner="b")
        result=self.store.analyze("a","verify",["بودجه"])
        self.assertEqual((result["state"],result["value"],result["source_count"]),("consistent",12,2))
        for m in result["matches"]:
            body=self.store.get("a",m["source_id"])["body"]
            self.assertEqual(body[m["start"]:m["end"]],m["excerpt"])
        self.assertEqual(self.store.analyze("a","sum",["بودجه","هزینه"])["value"],17)
        c=self.add("fact | بودجه | 13",url="https://example.test/c")
        self.assertEqual(self.store.analyze("a","verify",["بودجه"])["state"],"conflict")
        self.assertIsNone(self.store.analyze("a","sum",["بودجه","هزینه"])["value"])
        self.store.delete("a",c["id"]);self.store.delete("a",b["id"])
        self.assertEqual(self.store.analyze("a","verify",["بودجه"])["state"],"insufficient")
        self.assertEqual(self.store.analyze("a","sum",["بودجه","هزینه"])["state"],"insufficient")

    def test_evidence_overflow_abstains_instead_of_truncating(self):
        for i in range(21):
            self.add(f"source {i}\nfact | budget | {i}",url=f"https://example.test/{i}")
        result=self.store.analyze("a","verify",["budget"])
        self.assertEqual((result["state"],result["value"],result["matches"]),("too_many",None,[]))

    def test_authenticated_worker_no_inference_no_fetch(self):
        with patch.object(worker,"KNOWLEDGE_DB",str(self.path)),patch.object(worker,"TOKEN","test-private-token-"+"x"*35),patch.object(worker,"request_json",side_effect=AssertionError("Knowledge cannot contact other services")) as req,worker.ThreadingHTTPServer(("127.0.0.1",0),worker.Handler) as server:
            thread=Thread(target=server.serve_forever,daemon=True);thread.start()
            try:
                def post(payload,auth=True):
                    c=HTTPConnection("127.0.0.1",server.server_port,timeout=5)
                    try:
                        c.request("POST","/v1/knowledge",json.dumps(payload,ensure_ascii=False).encode(),{"Authorization":"Bearer "+(worker.TOKEN if auth else ""),"Content-Type":"application/json"})
                        response=c.getresponse();return response.status,json.loads(response.read())
                    finally:c.close()
                self.assertEqual(post({"action":"list","owner":"a"},False)[0],401)
                self.assertEqual(post({"action":"seed","owner":"a"})[0],400)
                self.assertEqual(post({"action":"seed","owner":"a","confirm":True})[1],{"added":10,"skipped":0})
                self.assertEqual(post({"action":"seed","owner":"a","confirm":True})[1],{"added":0,"skipped":10})
                self.assertEqual(post({"action":"list","owner":"b"})[1]["records"],[])
                self.assertEqual(post({"action":"search","owner":"a","query":"SQLite notes"})[1]["status"],"matches")
                self.assertEqual(post({"action":"search","owner":"b","query":"SQLite notes"})[1]["status"],"no_match")
                self.assertEqual(post({"action":"add","owner":"a","title":"A","url":"https://example.test/one","rights":"owner","body":"report\nfact | x | 3","confirm":True})[0],200)
                self.assertEqual(post({"action":"add","owner":"a","title":"B","url":"https://example.test/two","rights":"owner","body":"report\nfact | y | 4","confirm":True})[0],200)
                r=post({"action":"analyze","owner":"a","operation":"sum","keys":["x","y"]})
                self.assertEqual((r[0],r[1]["value"]),(200,7))
                self.assertEqual(post({"action":"analyze","owner":"b","operation":"sum","keys":["x","y"]})[1]["state"],"insufficient")
                req.assert_not_called()
            finally:server.shutdown();thread.join(timeout=5)

if __name__=="__main__":unittest.main()
