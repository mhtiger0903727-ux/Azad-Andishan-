"""Unit tests for local-only inference endpoint restrictions; no model downloads."""
import importlib.util
import pathlib
import socket
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1] / "training"))

spec = importlib.util.spec_from_file_location("worker", pathlib.Path(__file__).resolve().parents[1] / "ops/ai-worker/server.py")
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)


def addr(ip):
    return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, 11434))]


class NetworkTests(unittest.TestCase):
    @patch.object(worker.socket, "getaddrinfo", return_value=addr("172.18.0.4"))
    def test_private_inference_service_allowed(self, _resolve):
        self.assertEqual(worker.private_service_url("http://ollama:11434/api/chat"), "http://ollama:11434/api/chat")

    @patch.object(worker.socket, "getaddrinfo", return_value=addr("8.8.8.8"))
    def test_public_inference_rejected(self, _resolve):
        with self.assertRaises(ValueError):
            worker.private_service_url("https://external.example/inference")

    @patch.object(worker.socket, "getaddrinfo", return_value=addr("169.254.169.254"))
    def test_link_local_metadata_rejected(self, _resolve):
        with self.assertRaises(ValueError):
            worker.private_service_url("http://metadata.local/")

    @patch.object(worker, "TEXT_ADAPTER", "http://brain:8090/v1/infer")
    @patch.object(worker, "request_json", return_value={"text": "test"})
    def test_unrecognized_model_response_is_rejected(self, _request):
        with self.assertRaises(ValueError):
            worker.process("chat", {"prompt": "hello"})

    @patch.object(worker, "TEXT_ADAPTER", "http://brain:8090/v1/infer")
    @patch.object(worker, "request_json", return_value={"text":"test","provenance":{"architecture":"azad-decoder-v1","initialization":"random","origin":"owner-trained"}})
    def test_owner_trained_response_is_accepted(self, _request):
        self.assertEqual(worker.process("chat", {"prompt":"hello"})["text"], "test")

    @patch.object(worker, "TEXT_ADAPTER", "http://brain:8090/v1/infer")
    @patch.object(worker, "request_json", return_value={"text":"42","provenance":{"architecture":"azad-local-reasoning-v1","initialization":"deterministic","origin":"owner-programmed"}})
    def test_local_programmed_reasoning_only_for_chat(self, req):
        result=worker.process("chat", {"prompt":"21*2"})
        self.assertEqual(result["engine"],"azad-local-reasoning-v1")
        self.assertTrue(req.call_args.args[1]["allow_local_reasoning"])

    @patch.object(worker, "TEXT_ADAPTER", "http://brain:8090/v1/infer")
    @patch.object(worker, "SEARCH", "http://search:8080")
    @patch.object(worker, "request_json", side_effect=[{"results":[]},{"text":"42","provenance":{"architecture":"azad-local-reasoning-v1","initialization":"deterministic","origin":"owner-programmed"}}])
    def test_local_programmed_reasoning_not_accepted_as_search(self,req):
        with self.assertRaises(ValueError):
            worker.process("search", {"prompt":"21*2"})
        self.assertFalse(req.call_args.args[1]["allow_local_reasoning"])

    def test_redirect_rejected(self):
        with self.assertRaises(ValueError):
            worker.NoRedirect().redirect_request(None, None, 302, "redirect", {}, "https://external.example/")


if __name__ == "__main__":
    unittest.main()
