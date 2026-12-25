"""Correct ACS covariates from the 2018–2022 five-year summary files. No key required."""
import csv
import io
import json
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent
BASE = 'https://www2.census.gov/programs-surveys/acs/summary_file/2022/table-based-SF/data/5YRData/acsdt5y2022-'
NO_INSURANCE = [*range(5,30,3), *range(33,58,3)]
NO_DIPLOMA = list(range(2,17))


def percent(record, group, components):
    def value(i):
        v = record[f'{group}_E{i:03}']
        return int(v) if v.isdigit() else None
    denom = value(1)
    parts = [value(i) for i in components]
    if not denom or None in parts:
        return None
    if sum(parts) > denom:
        raise ValueError('Invalid denominator')
    return round(100 * sum(parts) / denom, 2)


def counties(group):
    with urlopen(BASE + group.lower() + '.dat', timeout=100) as response:
        reader = csv.DictReader(io.TextIOWrapper(response, 'utf-8-sig'), delimiter='|')
        found = False
        for row in reader:
            key = row['GEO_ID']
            if key.startswith('0500000US'):
                found = True
                yield key[9:], row
            elif found and key[:3] > '050':
                break


def refresh():
    # Retain names and unrelated ACS estimates from the existing 2022 county extract.
    path = ROOT / 'data/census.csv'
    with path.open() as file:
        rows = {r['FIPS']: r for r in csv.DictReader(file)}
    for table, field, parts in [('B27001','Pct_Uninsured',NO_INSURANCE),
                                ('B15003','Pct_No_HS',NO_DIPLOMA),
                                ('B17001','Pct_Poverty',[2])]:
        values = {f: percent(row, table, parts) for f,row in counties(table)}
        print(table, len(values), [values.get(k) for k in ('01001','32031','32003')], flush=True)
        if set(rows) - set(values):
            raise ValueError(f'Missing expected counties in {table}')
        for key, record in rows.items():
            record[field] = values[key]
    with path.with_suffix('.new').open('w',newline='') as out:
        writer = csv.DictWriter(out, list(next(iter(rows.values()))),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows.values())
    path.with_suffix('.new').replace(path)


def places():
    q = urlencode({'$select':'year,locationid,measureid,data_value,low_confidence_limit,high_confidence_limit',
                   '$where':"measureid in ('CASTHMA','COPD','CSMOKING') AND datavaluetypeid='CrdPrv'",
                   '$limit':20000,'$order':'locationid,measureid'})
    with urlopen('https://data.cdc.gov/resource/fu4u-a9bh.json?' + q, timeout=90) as r:
        data = json.load(r)
    if len(data)!=9435:
        raise ValueError('Unexpected PLACES size')
    print('PLACES', len(data), set(r['year'] for r in data))
    (ROOT/'data/places_county.json').write_text(json.dumps(data))


if __name__ == '__main__':
    refresh()
    places()
