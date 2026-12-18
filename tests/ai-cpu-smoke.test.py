from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "training"))
from smoke_cpu import arrays, fixture, initialize, loss_and_grad, np, run


class SmokeTests(unittest.TestCase):
    def test_gradients_against_finite_difference(self):
        p = initialize(np.random.default_rng(42), 4)
        x, y = arrays(fixture([1, 2]))
        _, g = loss_and_grad(p, x, y, True)
        epsilon = 1e-5
        for key, index in [("embedding", (256, 0)), ("recurrent", (0, 0)),
                           ("hidden_bias", (0,)), ("output", (0, 0)),
                           ("output_bias", (0,))]:
            old = p[key][index]
            p[key][index] = old + epsilon
            plus, _ = loss_and_grad(p, x, y)
            p[key][index] = old - epsilon
            minus, _ = loss_and_grad(p, x, y)
            p[key][index] = old
            self.assertAlmostEqual(g[key][index], (plus - minus) / (2 * epsilon), places=6)

    def test_small_training(self):
        result = run(steps=50, width=8)
        self.assertTrue(result["diagnostic_passed"])
        self.assertLess(result["final_validation_loss"], result["initial_validation_loss"])
        self.assertFalse(result["validated_for_production"])


if __name__ == "__main__":
    unittest.main()
