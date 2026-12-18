import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"training"))
from instruction_data import dataset, format_prompt, validate

class InstructionDataTests(unittest.TestCase):
    def test_exact_reproducibility(self):
        records,report=dataset()
        actual=json.loads((Path(__file__).resolve().parents[1]/"training/instruction-data-report.json").read_text())
        self.assertEqual(report,actual)
        self.assertEqual(len(records),1772)
        self.assertFalse(report["teacher_ai_used"])

    def test_calculated_answers(self):
        records,_=dataset()
        for r in records:
            task, args=r["group"].split(":",1)
            if task=="addition":
                a,b=map(int,args.split(","))
                self.assertEqual(r["answer"],str(a+b))
            elif task=="compare":
                a,b=map(int,args.split(","))
                self.assertEqual(r["answer"],">" if a>b else "<" if a<b else "=")
            elif task=="count":
                self.assertEqual(r["answer"],args.split(",")[1])
            elif task=="copy":
                self.assertEqual(r["answer"],args)
            elif task=="parity":
                self.assertEqual(r["answer"],("even","odd")[int(args)%2] if r["language"]=="en" else ("زوج","فرد")[int(args)%2])

    def test_tampered_split_rejected(self):
        records,_=dataset()
        r=records[0]
        r["split"]="test" if r["split"]!="test" else "train"
        with self.assertRaises(ValueError): validate(records)

    def test_role_format(self):
        self.assertEqual(format_prompt("سلام","زمینه"),"زمینه\n\nکاربر: سلام\nدستیار:")

if __name__=="__main__": unittest.main()
