"""Offline integer/rational arithmetic, parser safety, independent test sets."""
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"training"))
from local_reasoning import calculate, solve_prompt, CalculationError, PROVENANCE
from reasoning_data import dataset, solver_benchmark

class ReasoningTests(unittest.TestCase):
    def test_exact_fractions_precedence_and_persian_digits(self):
        for prompt,answer in [("حاصل ۱۲×(۵+۳)؟","96"),("Calculate 1.5 / 4","3/8"),
                              ("2+3*4","14"),("-(3+4)/2","-7/2"),("۰٫۱+۰٫۲","3/10"),
                              ("محاسبه: (٢+٣)÷٤","5/4"),("مقایسه: 2+3 و 2*3","<"),
                              ("19 زوج یا فرد؟","فرد"),("20 even or odd?","even")]:
            result=solve_prompt(prompt)
            self.assertEqual(result["text"],answer)
            self.assertEqual(result["provenance"],PROVENANCE)

    def test_does_not_execute_or_guess(self):
        for prompt in ("__import__('os')","Calculate open('/etc/passwd')","hello","حاصل تلاش چیست؟","2^4","3;2+1","eval(1+2)"):
            self.assertIsNone(solve_prompt(prompt))

    def test_invalid_is_bounded(self):
        for expr in ("1/0","2**3","(" * 25+"1+2"+")"*25,"12345678901+2","1.2.3+4","1 + /2"):
            with self.assertRaises(CalculationError):
                calculate(expr)
        self.assertTrue(solve_prompt("محاسبه: 3/0")["calculation_error"])

    def test_semantically_disjoint_procedural_fixture(self):
        items,report=dataset()
        report["local_solver_holdout"]=solver_benchmark(items)
        expected=json.loads((Path(__file__).resolve().parents[1]/"training/reasoning-data-report.json").read_text())
        self.assertEqual(report,expected)
        self.assertFalse(report["teacher_ai_used"])
        self.assertEqual(report["local_solver_holdout"]["groups"]["all"]["correct"],report["splits"]["test"])

if __name__=="__main__": unittest.main()
