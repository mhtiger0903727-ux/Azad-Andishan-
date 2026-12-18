"""Exact bounded evidence analysis, provenance and held-out data tests."""
import json
from pathlib import Path
import sys
import unittest
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"training"))
from azad_evidence import analyze,compact,parse_line,operation_keys
from evidence_data import dataset,counterfactual,no_evidence

def claim(key,value,source):return {"key":key,"value":value,"source":source}
class EvidenceTests(unittest.TestCase):
    def test_numeric_consensus_and_deduplication(self):
        rows=[claim("آمار",12,"a"),claim("امار",12,"b"),claim("other",8,"c")]
        self.assertEqual(analyze("verify",["آمار"],rows),{"state":"consistent","value":12,"refs":[1,2]})
        self.assertEqual(analyze("verify",["a"],[claim("a",2,"x"),claim("a",2,"x")])["state"],"insufficient")
    def test_conflict_prevents_calculation(self):
        rows=[claim("x",3,"a"),claim("x",4,"b"),claim("y",5,"c")]
        self.assertEqual(analyze("sum",["x","y"],rows),{"state":"conflict","value":None,"refs":[1,2,3]})
    def test_multi_source_sum_and_missing(self):
        rows=[claim("x",4,"a"),claim("y",-1,"b"),claim("z",10,"c")]
        self.assertEqual(analyze("sum",["x","y"],rows),{"state":"combined","value":3,"refs":[1,2]})
        self.assertEqual(analyze("sum",["x","missing"],rows),{"state":"insufficient","value":None,"refs":[1]})
        self.assertEqual(analyze("sum",["x","y"],[claim("x",4,"a"),claim("y",3,"a")])["state"],"insufficient")
    def test_only_explicit_claim_lines(self):
        self.assertEqual(parse_line("واقعیت | بودجه | ۱۲۳"),("بودجه",123))
        self.assertEqual(parse_line("fact | count | −42"),("count",-42))
        for line in ("text 42","fact|bad|1+2","fact|foo|__import__('os')","fact|a|2000000","fact|a|NaN"):
            self.assertIsNone(parse_line(line))
        with self.assertRaises(ValueError):analyze("sum",["x","x"],[])
        with self.assertRaises(ValueError):analyze("verify",["x"],[claim("x",True,"a")])
    def test_fixed_dataset_and_heldout_counterfactual(self):
        rows,report=dataset()
        self.assertEqual(report,json.loads((root/"training/evidence-data-report.json").read_text()))
        self.assertEqual(len(rows),1440)
        self.assertFalse(report["private_data_used"])
        test=[r for r in rows if r["split"]=="test"]
        self.assertEqual(len(test),216)
        for r in test:
            c=counterfactual(r)
            self.assertEqual(c["prompt"],r["prompt"])
            self.assertNotEqual(c["answer"],r["answer"])
            self.assertEqual(no_evidence(r)["answer"],"U|-")
            self.assertEqual(compact(analyze(r["operation"],r["keys"],r["claims"])),r["answer"])
if __name__=="__main__":unittest.main()
