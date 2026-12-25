"""Exercise the EPA eligibility rules and verify released results offline."""
import csv
from datetime import date
import json
import unittest
from xml.etree import ElementTree

import zipfile

import bundle
import monitors as m


def instrument(**changes):
    row = {"State Code": "32", "County Code": "003", "Local Site Name": "Test",
           "Parameter Code": "88101", "Units of Measure": "Micrograms/cubic meter (LC)",
           "Date Local": "2020-02-29", "Method Code": "738", "Event Type": "Included",
           "Sample Duration": "1 HOUR", "POC": "23", "Site Num": "0010",
           "Observation Count": "18", "Observation Percent": "75", "Arithmetic Mean": "2"}
    return {**row, **changes}


class MonitorTests(unittest.TestCase):
    def test_reproduction_download_matches_sources(self):
        expected = bundle.contents()
        with zipfile.ZipFile(m.OUT / "reproduce.zip") as archive:
            self.assertEqual(sorted(archive.namelist()), sorted(expected))
            for name, raw in expected.items():
                self.assertEqual(archive.read(name), raw, name)

    def test_exclusions(self):
        self.assertIsNone(m.filter_reason(instrument()))
        for field, value in [("Method Code", "236"), ("Method Code", "238"),
                             ("Sample Duration", "24-HR BLK AVG"), ("Event Type", "Excluded"),
                             ("Observation Count", "17"), ("Observation Percent", "70")]:
            self.assertIsNotNone(m.filter_reason(instrument(**{field: value})))
        with self.assertRaises(ValueError):
            m.filter_reason(instrument(**{"Units of Measure": "ppm"}))

    def test_instrument_and_site_are_different_units(self):
        row = instrument()
        other = instrument(**{"POC": "4", "Arithmetic Mean": "6"})
        _, series, counts = m.sites_for_year([row, row, other], 2020)
        self.assertEqual(counts["duplicate"], 1)
        self.assertEqual(series["32003", "0010"][date(2020, 2, 29)], 4)
        with self.assertRaisesRegex(ValueError, "Conflicting"):
            m.sites_for_year([row, instrument(**{"Arithmetic Mean": "5"})], 2020)

    def test_quarterly_gate_in_leap_year(self):
        days = m.calendar(2020)
        self.assertEqual(m.coverage(days, 2020), ([91, 91, 92, 92], True))
        self.assertTrue(m.coverage(days[22:], 2020)[1])
        self.assertFalse(m.coverage(days[23:], 2020)[1])

    def test_signed_difference_ties_and_missing_day(self):
        model = {i: 3 for i in range(12)}
        observed = {i: 5 for i in range(11)}
        model[11] = 1000
        self.assertEqual(m.peaks(observed), set(range(10)))
        result = m.compare(model, observed)
        self.assertEqual((result["days"], result["bias"], result["mae"]), (11, -2, 2))

    def test_release_matches_daily_pairs_and_study(self):
        release = json.loads((m.OUT / "monitors.json").read_text())
        self.assertEqual(len(release["rows"]), 10)
        with (m.OUT / "paired-days.csv").open() as stream:
            pairs = list(csv.DictReader(stream))
        self.assertEqual(len(pairs), 3650)
        for row in release["rows"]:
            county = row["fips"]
            year = str(row["year"])
            study = json.loads((m.OUT.parent / "study/daily" / f"{county}.json").read_text())
            model = dict(zip(m.calendar(int(year)), study[year]["county"], strict=True))
            obs = {}
            for record in pairs:
                if record["fips"] == county and record["date"].startswith(year):
                    d = date.fromisoformat(record["date"])
                    self.assertNotIn(d, obs)
                    self.assertEqual(model[d], float(record["modelMean"]))
                    obs[d] = float(record["observedMean"])
                    self.assertTrue(1 <= int(record["sites"]) <= row["sites"])
            daily = json.loads((m.OUT / f"{county}-{year}.json").read_text())
            self.assertEqual(len(daily), row["days"])
            observed_peaks = m.peaks(obs)
            modeled_peaks = m.peaks({d: model[d] for d in obs})
            for stamp, modeled, observed, nsites, model_peak, obs_peak in daily:
                d = date.fromisoformat(stamp)
                self.assertEqual((model[d], obs[d]), (modeled, observed))
                self.assertEqual((d in modeled_peaks, d in observed_peaks), (model_peak, obs_peak))
                self.assertTrue(1 <= nsites <= row["sites"])
            for field, value in m.compare(model, obs).items():
                self.assertEqual(row[field], value)
            ElementTree.parse(m.OUT.parent / row["figure"].lstrip("/"))
