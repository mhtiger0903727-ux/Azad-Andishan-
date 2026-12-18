"""Private memory storage, scoped retrieval, consent and deletion, no external AI."""
import importlib.util
import json
import os
from pathlib import Path
import tempfile
from threading import Thread
from http.client import HTTPConnection
import sys
import unittest
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"training"))
from azad_memory import MemoryStore,format_memory_prompt,MAX_NOTES,MAX_TURNS,terms
spec=importlib.util.spec_from_file_location("memory_worker",ROOT/"ops/ai-worker/server.py")
worker=importlib.util.module_from_spec(spec);spec.loader.exec_module(worker)

class MemoryTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)/"private"/"memory.sqlite"
        self.store=MemoryStore(self.path)
    def tearDown(self):self.temp.cleanup()
    def test_persistence_permissions_and_isolation(self):
        rid=self.store.add_note("owner-a","نام پروژه آزاد اندیشان")
        other=MemoryStore(self.path)
        self.assertEqual(other.list("owner-a")["records"][0]["id"],rid)
        self.assertEqual(other.list("owner-b")["records"],[])
        self.assertEqual(other.retrieve("owner-b","آزاد اندیشان",0),[])
        self.assertEqual(other.delete("owner-b",rid),0)
        self.assertEqual(os.stat(self.path).st_mode&0o777,0o600)
        with self.assertRaises(ValueError):other.list("x' OR 1=1 --")

    def test_bilingual_note_retrieval(self):
        pairs=[
          ("پروژه آزاد اندیشان","آزاد اندیشان چیست؟"),
          ("خواننده محمد تقی پور","نام خواننده کیست؟"),
          ("موسیقی کوه عشق","آلبوم کوه عشق"),
          ("رنگ مورد علاقه فیروزه‌ای","رنگ فيروزه اي"),
          ("علاقه به کوهنوردی","برنامه کوهنوردی"),
          ("زبان مازندرانی","متن مازندراني"),
          ("preferred keyboard layout Persian","keyboard layout?"),
          ("favorite instrument guitar","guitar instrument"),
          ("project orchard deadline Friday","orchard deadline"),
          ("travel destination Lisbon","destination Lisbon"),
          ("preferred audio format WAV","audio format WAV"),
          ("garden flower tulip","tulip flower"),
        ]
        for note,_ in pairs:self.store.add_note("a",note)
        for note,query in pairs:
            self.assertEqual(self.store.retrieve("a",query,0)[0]["prompt"],note,query)

    def test_recent_turns_and_no_implicit_storage(self):
        self.assertEqual(self.store.retrieve("a","hello",0),[])
        self.assertEqual(self.store.list("a")["records"],[])
        self.store.add_turn("a","سلام","سلام به شما",0)
        self.store.add_turn("a","موسیقی","گیتار",0)
        self.assertEqual(len(self.store.retrieve("a","ادامه بده",0)),2)

    def test_delete_invalidates_inflight_save_and_owner_only(self):
        self.store.add_turn("a","test","reply",0)
        rid=self.store.add_note("a","private")
        self.store.add_note("b","unrelated")
        self.assertEqual(self.store.delete("a",rid),1)
        self.assertIsNone(self.store.add_turn("a","old","reply",0))
        epoch=self.store.epoch("a")
        self.assertEqual(self.store.delete("a"),1)
        self.assertIsNone(self.store.retrieve("a","test",epoch))
        self.assertIsNone(self.store.add_turn("a","old","reply",epoch))
        self.assertEqual(len(self.store.list("b")["records"]),1)
        self.assertEqual(self.store.list("a")["records"],[])

    def test_retention_and_pagination(self):
        for i in range(MAX_NOTES+1):self.store.add_note("a",f"note {i}")
        for i in range(MAX_TURNS+1):self.store.add_turn("a",f"prompt {i}","answer",0)
        records=[];offset=0
        while offset is not None:
            result=self.store.list("a",offset)
            records+=result["records"];offset=result["next_offset"]
        self.assertEqual(len(records),MAX_NOTES+MAX_TURNS)
        self.assertNotIn("note 0",[r["prompt"] for r in records])
        self.assertNotIn("prompt 0",[r["prompt"] for r in records])

    def test_context_budget_and_untrusted_marker(self):
        records=[{"kind":"note","prompt":"نام پروژه کوه عشق","response":""}]
        base,count=format_memory_prompt("instruction","سوال",records,96)
        self.assertEqual(count,0)
        self.assertNotIn("کوه عشق",base)
        full,count=format_memory_prompt("instruction","سوال",records,1024)
        self.assertEqual(count,1)
        self.assertIn("untrusted",full)
        self.assertIn("کوه عشق",full)
        self.assertLessEqual(len(full.encode())+1,1024)
        with self.assertRaises(ValueError):format_memory_prompt("x","y",[{"kind":"shell"}],1024)

    def test_worker_no_memory_without_optin_or_in_search(self):
        response={"text":"answer","provenance":{"architecture":"azad-decoder-v1","initialization":"random","origin":"owner-trained"},"memory_context_included":1}
        self.store.add_note("a","favorite guitar")
        with patch.object(worker,"MEMORY_DB",str(self.path)),patch.object(worker,"TEXT_ADAPTER","http://brain:8090/v1/infer"),patch.object(worker,"request_json",return_value=response) as req:
            self.assertNotIn("memory",worker.process("chat",{"prompt":"guitar"}))
            self.assertNotIn("memory_records",req.call_args.args[1])
            self.assertEqual(len(self.store.list("a")["records"]),1)
            result=worker.process("chat",{"prompt":"guitar"},{"owner":"a","epoch":0})
            self.assertEqual(result["memory"],{"retrieved":1,"included":1,"saved":True})
            self.assertEqual(req.call_args.args[1]["memory_records"][0]["prompt"],"favorite guitar")
            self.assertEqual(len(self.store.list("a")["records"]),2)
            with self.assertRaises(ValueError):worker.process("search",{"prompt":"guitar"},{"owner":"a","epoch":0})

    def test_http_memory_owner_and_confirmation(self):
        with patch.object(worker,"MEMORY_DB",str(self.path)),patch.object(worker,"TOKEN","test-private-token-"+"x"*35),worker.ThreadingHTTPServer(("127.0.0.1",0),worker.Handler) as server:
            thread=Thread(target=server.serve_forever,daemon=True);thread.start()
            try:
                def post(payload,auth=True):
                    con=HTTPConnection("127.0.0.1",server.server_port,timeout=5)
                    try:
                        con.request("POST","/v1/memory",json.dumps(payload),{"Authorization":"Bearer "+(worker.TOKEN if auth else ""),"Content-Type":"application/json"})
                        response=con.getresponse()
                        return response.status,json.loads(response.read())
                    finally:con.close()
                self.assertEqual(post({"action":"list","owner":"a"},False)[0],401)
                self.assertEqual(post({"action":"note","owner":"a","text":"private note"})[0],200)
                self.assertEqual(post({"action":"list","owner":"b"})[1]["records"],[])
                self.assertEqual(post({"action":"clear","owner":"a"})[0],400)
                self.assertEqual(post({"action":"clear","owner":"a","confirm":True})[1]["deleted"],1)
                self.assertEqual(post({"action":"list","owner":"a"})[1]["records"],[])
            finally:server.shutdown();thread.join(timeout=5)

if __name__=="__main__":unittest.main()
