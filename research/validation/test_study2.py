"""No mortality records or network access are needed to exercise Study 2."""
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest
from xml.etree import ElementTree

import study2 as s


class GateTests(unittest.TestCase):
    def setUp(self):
        self.rows, self.features = s.synthetic()

    def test_review_and_digest_required(self):
        raw = b"software fixture"
        template = json.loads((s.HERE / "review-template.json").read_text())
        codes = set(self.features)
        with self.assertRaisesRegex(ValueError, "Manual review"):
            s.review_input(template, raw, codes)
        template.update(verified_for_local_analysis=True, county_file_sha256=hashlib.sha256(raw).hexdigest(),
                        reviewed_on="2025-01-01", spot_checked_fips=sorted(codes)[:3])
        template["source_records"] = dict.fromkeys(template["source_records"], "test record")
        s.review_input(template, raw, codes)
        with self.assertRaisesRegex(ValueError, "does not match"):
            s.review_input(template, raw + b"x", codes)
        with self.assertRaisesRegex(ValueError, "measure"):
            s.review_input(dict(template, measure="crude"), raw, codes)

    def test_missing_duplicate_and_unapproved_columns(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            s.cohort(self.rows + self.rows, self.features)
        with self.assertRaisesRegex(ValueError, "Every fixed"):
            s.cohort(self.rows[1:], self.features)
        self.rows[0]["overallRisk"] = "52"
        with self.assertRaisesRegex(ValueError, "Unexpected"):
            s.cohort(self.rows, self.features)

    def test_suppressed_outcomes_remain_blank(self):
        self.rows[0]["status"] = "suppressed"
        with self.assertRaisesRegex(ValueError, "withheld"):
            s.cohort(self.rows, self.features)
        for key in s.HEADER[2:5]:
            self.rows[0][key] = ""
        sample, audit = s.cohort(self.rows, self.features)
        self.assertEqual(audit["excludedReasons"], {"suppressed": 1})
        self.assertEqual(len(sample), 95)

    def test_rate_and_covariate_checks(self):
        for key, value in [("age_adjusted_rate", "nan"), ("upper95", "0"), ("lower95", "-1"),
                           ("smoking_pct", "101"), ("rucc", "0"), ("longitude", "inf")]:
            invalid = [dict(self.rows[0], **{key: value})] + self.rows[1:]
            with self.subTest(key=key), self.assertRaises(ValueError):
                s.cohort(invalid, self.features)

    def test_private_output_guard(self):
        for path in [s.ROOT, s.ROOT / "public/validation/output", s.HERE / "../other"]:
            with self.assertRaisesRegex(ValueError, "outside"):
                s.private_path(Path(path))

    def test_study1_aggregation(self):
        exposures = s.exposures()
        self.assertEqual(len(exposures), 3059)
        data = json.loads((s.EXPOSURE.parent / "daily/32031.json").read_text())
        series = [row["county"] for row in data.values()]
        self.assertAlmostEqual(exposures["32031"][0], sum(map(sum, series)) / 1826)
        expected = 20 * sum(sum(sorted(values)[-10:]) / sum(values) for values in series)
        self.assertAlmostEqual(exposures["32031"][1], expected)


@unittest.skipUnless(importlib.util.find_spec("numpy"), "Install research/validation/requirements.txt")
class PredictionTests(unittest.TestCase):
    def setUp(self):
        self.sample, self.audit = s.cohort(*s.synthetic())

    def test_holding_out_region_prevents_outcome_leakage(self):
        import numpy as np
        report, res = s.evaluate(self.sample)
        changed = [(c, x, y + 10 if c.startswith("32") else y, pt, stable)
                   for c, x, y, pt, stable in self.sample]
        after, res2 = s.evaluate(changed)
        self.assertEqual(report["folds"]["West"]["penalties"], after["folds"]["West"]["penalties"])
        west = [row[0].startswith("32") for row in self.sample]
        for name in s.MODELS:
            np.testing.assert_allclose(res2[name][west] - res[name][west], 10)

    def test_training_standardization_and_constant_column(self):
        import numpy as np
        x = np.array([[0., 1.], [2., 1.], [5., 1.], [-700., 1.]])
        y = np.array([10., 12., 44., -50.])
        # z = [-1, 1] in training. Intercept = 11, slope = 2/(2+2).
        predicted = s.fit_predict(x, y, [0, 1], [2, 3], 2)
        self.assertAlmostEqual(predicted[0], 13)
        self.assertAlmostEqual(predicted[1], 11 - 701 / 2)

    def test_buffer_and_geographic_holdout(self):
        import numpy as np
        labels = np.repeat(["a", "b", "c", "d"], 12)
        dist = np.full((48, 48), 200.)
        dist[0, 12] = dist[12, 0] = 20
        groups = list(s.splits(labels, np.arange(48), dist, 100))
        self.assertNotIn(12, groups[0][1])
        self.assertIn(12, groups[1][2])
        for _, train, test in groups:
            self.assertTrue(set(labels[train]).isdisjoint(labels[test]))
        with self.assertRaises(s.InsufficientSupport):
            list(s.splits(labels, np.arange(48), dist, 250))

    def test_reproducible_full_synthetic_run(self):
        report, plot = s.run(self.sample, self.audit, synthetic_only=True)
        self.assertEqual(report, s.run(self.sample, self.audit, synthetic_only=True)[0])
        self.assertTrue(report["syntheticOnly"])
        self.assertIn("SYNTHETIC TEST", plot)
        ElementTree.fromstring(plot)
        for key in ("regionHoldout", "random", "buffer100km", "narrowerInterval"):
            result = report[key]
            self.assertEqual(sum(f["n"] for f in result["folds"].values()), result["all"]["n"])
            self.assertEqual(result["metro"]["n"] + result["nonmetro"]["n"], result["all"]["n"])
            mae = result["all"]["mae"]
            self.assertAlmostEqual(mae["meanPlusPeaks"] - mae["mean"], result["all"]["pairedChange"])
            self.assertEqual(set(result["moransI"]), set(s.MODELS))
        self.assertEqual(report["regionHoldout"]["all"]["n"], 96)
        self.assertLess(report["narrowerInterval"]["all"]["n"], 96)
