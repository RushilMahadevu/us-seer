"""Tiny offline scenarios. All numbers and identifiers in fixtures are synthetic."""
import math
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from study import (calendar, compare, complete, geography, ranks,
                   read_source, select, spearman, summary, summarize)

FIXTURE = Path(__file__).parent / "fixtures/synthetic.csv"


class SourceTests(unittest.TestCase):
    def test_leap_and_missing(self):
        groups, counts = read_source(FIXTURE)
        self.assertEqual(counts[2020, "01001"], 3)
        days = groups[2020, "01001"]
        self.assertEqual(len(days["county"]), 366)
        self.assertEqual(days["county"][58:61].tolist(), [2, 0, 3])
        self.assertEqual(days["population"][59], 0)
        self.assertTrue(math.isnan(days["population"][60]))
        self.assertFalse(complete(days["population"], 2020))
        self.assertFalse(complete([1] * 365, 2020))
        self.assertTrue(complete([1] * 365, 2021))
        self.assertNotIn("29FEB2021", calendar(2021))

    def test_invalid_rows_abort(self):
        with TemporaryDirectory() as temp:
            src = Path(temp) / "bad.csv"
            for values, error in [
                ("01MAR2020,1,1,9,8,3,4", "Duplicate"),
                ("31APR2020,1,1,9,8,3,4", "Invalid date"),
                ("01JAN2020,1,1,9,8,nan,4", "Invalid county"),
                ("01JAN2020,1,1,9,8,0,-1", "Invalid population"),
                ("01JAN2020,1,1,9,8,0,inf", "Invalid population"),
                ("01JAN2020,1,0000,9,8,0,1", "Invalid source FIPS"),
            ]:
                with self.subTest(values=values):
                    src.write_text(FIXTURE.read_text() + "2020," + values + "\n")
                    with self.assertRaisesRegex(ValueError, error):
                        read_source(src)

    def test_membership_independent_of_maps_and_other_weight(self):
        series = {"county": [7] * 365, "population": [8] * 365}
        groups = {(y, f): series for y in (2018, 2019) for f in ("99777", "01001")}
        groups[2018, "01003"] = series
        groups[2019, "01001"] = {**series, "population": [math.nan] * 365}
        tables, coverage = summarize(groups, (2018, 2019))
        self.assertEqual(coverage["county"], {"fixed": 2, "annual": {2018: 3, 2019: 2}})
        self.assertEqual(coverage["population"], {"fixed": 1, "annual": {2018: 3, 2019: 1}})
        self.assertIn("99777", select(tables["county"][2018], "fixed"))
        self.assertNotIn("01003", select(tables["county"][2018], "fixed"))
        self.assertIn("01003", select(tables["county"][2018], "annual"))

    def test_changed_fips(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / "county_data.json").write_text('{"09110":{"County_Name":"Different region"}}')
            (folder / "counties-10m.json").write_text(
                '{"objects":{"counties":{"geometries":[{"id":"09001","properties":{"name":"Fairfield"}}]}}}')
            display, names, geo = geography({"09001", "99777"}, folder)
            self.assertEqual(display["09001"], "Fairfield County, Connecticut")
            self.assertNotIn("09110", display)
            self.assertNotIn("09001", names)
            self.assertNotIn("99777", geo)


class AnalysisTests(unittest.TestCase):
    def test_zero_and_flat(self):
        self.assertIsNone(summary([0] * 365)["peak10"])
        flat = summary([2] * 365)
        self.assertAlmostEqual(flat["peak5"], 5 / 365 * 100)
        self.assertAlmostEqual(flat["peak20"], 20 / 365 * 100)
        self.assertIsNone(spearman({"x": flat, "y": flat}))

    def test_mean_median_peak(self):
        stats = summary([0] * 183 + [4] * 182 + [20])
        self.assertEqual(stats["median"], 2)
        self.assertEqual(stats["mean"], 748 / 366)
        self.assertAlmostEqual(stats["peak10"], 56 / 748 * 100)

    def test_cutoff_ties_and_unrounded_stats(self):
        t = {i: {"mean": x, "median": y}
             for i, (x, y) in enumerate([(1, 2), (4, 2), (4, 3), (3.99999999, 3), (2, 1)])}
        self.assertEqual(ranks(t, "mean"), {1: 1, 2: 1, 3: 3, 4: 4, 0: 5})
        self.assertEqual(ranks(t, "mean", average=True)[1], 1.5)
        row = compare(2020, t, 10)
        self.assertEqual((row["meanGroup"], row["medianGroup"], row["outside"], row["pct"]), (2, 2, 1, 50))
        with self.assertRaises(ValueError):
            compare(2020, {}, 10)

    def test_spearman_and_ceiling(self):
        t = {i: {"mean": i, "median": 11 - i} for i in range(11)}
        row = compare(2019, t, 10)
        self.assertEqual(row["spearman"], -1)
        self.assertEqual(row["meanGroup"], 2)
        self.assertEqual(row["pct"], 100)
        self.assertEqual(row["maxAbsShift"], 10)


if __name__ == "__main__":
    unittest.main()
