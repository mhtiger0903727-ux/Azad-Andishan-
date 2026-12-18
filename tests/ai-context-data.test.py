"""Reproducible, isolated synthetic memory-context training and test samples."""
import json
from pathlib import Path
import sys
import unittest
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"training"))
from context_data import dataset,render,counterfactual,CONTEXT

class ContextDataTests(unittest.TestCase):
    def test_reproducibility_and_disjoint_semantic_groups(self):
        rows,report=dataset()
        self.assertEqual(report,json.loads((root/"training/context-data-report.json").read_text()))
        self.assertEqual(len(rows),1440)
        self.assertFalse(report["private_data_used"])
        self.assertFalse(report["teacher_ai_used"])
        groups=defaultdict(set)
        for r in rows:groups[r["group"]].add(r["split"])
        self.assertTrue(all(len(v)==1 for v in groups.values()))
        self.assertEqual(len(groups),720)

    def test_records_fit_only_extended_window_and_are_actual_serving_format(self):
        rows,_=dataset()
        for r in rows:
            text,n=render(r,CONTEXT)
            self.assertEqual(n,2)
            self.assertEqual(text,r["formatted_prompt"])
            self.assertLessEqual(len(text.encode())+5,CONTEXT)
            old,n=render(r,96)
            self.assertEqual(n,0)
            self.assertNotIn("Historical excerpts",old)
            ablation,n=render(r,CONTEXT,False)
            self.assertEqual(n,0)
            self.assertNotIn("Historical excerpts",ablation)

    def test_counterfactual_changes_only_target_record_not_question(self):
        rows,_=dataset()
        cases=[r for r in rows if r["split"]=="test" and r["target_index"] is not None]
        self.assertEqual(len(cases),134)
        for r in cases:
            c=counterfactual(r)
            self.assertNotEqual(c["answer"],r["answer"])
            self.assertEqual(c["prompt"],r["prompt"])
            self.assertEqual(c["records"][1-r["target_index"]],r["records"][1-r["target_index"]])
            self.assertNotEqual(c["records"][r["target_index"]],r["records"][r["target_index"]])
            self.assertEqual(c["split"],"test")

if __name__=="__main__":unittest.main()
