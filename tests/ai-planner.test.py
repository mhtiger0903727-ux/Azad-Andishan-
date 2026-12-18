"""Owner-built planner benchmark and non-execution/authorization boundaries."""
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
import importlib.util
from http.client import HTTPConnection
from threading import Thread
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"training"))
from azad_planner import decide
from planner_benchmark import benchmark

spec=importlib.util.spec_from_file_location("planner_worker",root/"ops/ai-worker/server.py")
worker=importlib.util.module_from_spec(spec);spec.loader.exec_module(worker)

class PlannerTests(unittest.TestCase):
    def test_fixed_benchmark(self):
        actual=benchmark()
        self.assertEqual(actual,json.loads((root/"training/planner-report.json").read_text()))
        self.assertEqual(actual["hybrid_router"]["correct"],95)
        self.assertEqual(actual["classifier_only"]["correct"],72)
        self.assertFalse(actual["validated_for_production"])

    def test_missing_adapter_never_falls_back_to_chat(self):
        plan=decide("فیلم یک کوه بساز",{"chat","video"},{"chat"})
        self.assertEqual((plan["intent"],plan["mode"],plan["status"]),("video","video","unavailable"))
        self.assertFalse(plan["confirmation_required"])

    def test_chat_calculation_routes_only_when_configured(self):
        self.assertEqual(decide("5*8",{"chat"},{"chat"})["mode"],"chat")
        self.assertEqual(decide("5*8",set(),{"chat"})["status"],"unavailable")

    def test_voice_conversion_and_local_audio_separate(self):
        self.assertEqual(decide("صدای خواننده را عوض کن")["status"],"unavailable")
        self.assertEqual(decide("سرعت فایل صوتی را تنظیم کن",set(),set())["status"],"local")

    def test_multi_intent_and_negation_require_clarification(self):
        for prompt in ("عکس و فیلم بساز","do not create a picture","لطفاً یک عکس نساز","search and generate a video"):
            self.assertEqual(decide(prompt)["status"],"clarify")

    def test_no_arbitrary_actions_or_urls(self):
        for p in ("execute https://evil.example/ script", "delete all files", "/v1/admin", "run shell rm -rf"):
            self.assertNotEqual(decide(p)["status"],"ready")

    @patch.object(worker,"request_json",side_effect=AssertionError("Planner must not execute a network request"))
    @patch.object(worker,"TEXT_ADAPTER","http://brain:8090/v1/infer")
    @patch.object(worker,"SEARCH","")
    @patch.object(worker,"ADAPTERS",{"image":"","video":"","music":""})
    def test_worker_plan_is_pure_and_checks_intersection(self,req):
        plan=worker.plan({"prompt":"یک عکس بساز","allowed_modes":["chat","image"]})
        self.assertEqual(plan["status"],"unavailable")
        plan=worker.plan({"prompt":"محاسبه: 12*12","allowed_modes":["chat"]})
        self.assertEqual(plan["status"],"ready")
        self.assertEqual(plan["mode"],"chat")
        req.assert_not_called()
        for bad in ({"prompt":"سلام","allowed_modes":["shell"]},{"prompt":"سلام","allowed_modes":"chat"},{"prompt":None,"allowed_modes":[]}):
            with self.assertRaises(ValueError):worker.plan(bad)

    @patch.object(worker,"TOKEN","test-only-private-token-"+"x"*35)
    @patch.object(worker,"TEXT_ADAPTER","http://brain:8090/v1/infer")
    @patch.object(worker,"request_json",side_effect=AssertionError("Planner must not execute a network request"))
    def test_worker_http_preview_requires_token_and_creates_no_jobs(self,req):
        with worker.ThreadingHTTPServer(("127.0.0.1",0),worker.Handler) as server:
            thread=Thread(target=server.serve_forever,daemon=True)
            thread.start()
            jobs_before=worker.JOBS.copy()
            try:
                def post(payload,token=""):
                    con=HTTPConnection("127.0.0.1",server.server_port,timeout=5)
                    try:
                        con.request("POST","/v1/plan",json.dumps(payload),{"Authorization":"Bearer "+token,"Content-Type":"application/json"})
                        response=con.getresponse()
                        return response.status,json.loads(response.read())
                    finally:con.close()
                payload={"prompt":"5*8","allowed_modes":["chat"]}
                self.assertEqual(post(payload)[0],401)
                self.assertEqual(post({"prompt":"سلام","allowed_modes":["shell"]},worker.TOKEN)[0],400)
                status,body=post(payload,worker.TOKEN)
                self.assertEqual((status,body["intent"],body["status"]),(200,"calculation","ready"))
                self.assertEqual(worker.JOBS,jobs_before)
                req.assert_not_called()
            finally:
                server.shutdown()
                thread.join(timeout=5)

if __name__=="__main__":unittest.main()
