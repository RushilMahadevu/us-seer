"""Prepare contextual summaries. Keep all geography, source period and suppression distinctions."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT/'data'
PUBLIC = ROOT.parent/'public/data'


def read(name, *, encoding='utf-8-sig', skip=0):
    with (DATA/name).open(encoding=encoding, newline='') as f:
        for _ in range(skip):
            next(f)
        yield from csv.DictReader(f)


def num(val):
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def prepare():
    doctors = {r['State/Territory']:num(r['Rate (per 100,000 population)'])
               for r in read('hhs-ahrf.csv', skip=3)}
    rucc = {r['FIPS']:num(r['Value']) for r in read('usda_rucc.csv', encoding='latin1')
            if r['Attribute']=='RUCC_2023'}
    rates = {}
    for r in read('cdc_wonder.csv'):
        key = r['County Code']
        if not key or len(key)!=5 or not key.isdigit():
            continue
        value = num(r['Crude Rate'])
        rates[key] = dict(mortalityRate=value,
            mortalityStatus='suppressed' if r['Crude Rate']=='Suppressed' else
               'unavailable' if value is None else 'unstable' if (num(r['Deaths']) or 0)<20 else 'reported',
            mortalityCI=[num(r['Crude Rate Lower 95% Confidence Interval']),
                         num(r['Crude Rate Upper 95% Confidence Interval'])] if value is not None else None)
    conditions = {}
    for r in json.loads((DATA/'places_county.json').read_text()):
        if r['year'] != '2022':
            raise ValueError('PLACES release year changed')
        values = conditions.setdefault(r['locationid'], {})
        key = {'CASTHMA':'asthmaPrev','CSMOKING':'smokingPrev','COPD':'copdPrev'}[r['measureid']]
        if key in values:
            raise ValueError('Duplicate county measure')
        values[key] = num(r.get('data_value'))
        values[key+'CI'] = [num(r.get(k)) for k in ('low_confidence_limit','high_confidence_limit')]
    rows = {}
    for r in read('census.csv'):
        f = r['FIPS']
        if len(f)!=5 or f in rows:
            raise ValueError(f'Invalid FIPS {f}')
        rows[f] = dict(County_Name=r['County_Name'],population=int(r['Population']),
            medianIncome=num(r['Median_Income']),pctPoverty=num(r['Pct_Poverty']),
            pctUninsured=num(r['Pct_Uninsured']),pctNoHS=num(r['Pct_No_HS']),
            pctBlack=num(r['Pct_Black']),pctHispanic=num(r['Pct_Hispanic']),medianAge=num(r['Median_Age']),
            mdRate=doctors.get(r['County_Name'].split(', ')[-1]), rucc=rucc.get(f),
            **rates.get(f, {'mortalityStatus':'unavailable'}), **conditions.get(f,{}))
    return rows


def audit(result):
    from collections import Counter
    polygons = {r['id'] for r in json.loads((PUBLIC/'counties-10m.json').read_text())['objects']['counties']['geometries']}
    cities = json.loads((PUBLIC/'cities.json').read_text())
    exposure = set(json.loads((PUBLIC.parent/'study/names.json').read_text()))
    return {
        'contextRecords': len(result), 'mapRecords': len(polygons),
        'onlyContext': sorted(set(result)-polygons),
        'onlyMap': sorted(polygons-set(result)),
        'cityRows':len(cities),
        'citiesWithoutExposure':sum(r[2] not in exposure for r in cities),
        'mortality':dict(Counter(row['mortalityStatus'] for row in result.values())),
        'coverage':{key:sum(r.get(key) is not None for r in result.values())
                     for key in ['mortalityRate','copdPrev','asthmaPrev','smokingPrev',
                                 'pctPoverty','pctUninsured','pctNoHS','rucc','mdRate']},
        'interpretation': 'Context data are independent of exposure rankings. No boundary remapping or imputation.',
        'dates':{'mortality':'2018–22 pooled crude J40–J47','PLACES':'2022 crude county, release 2024',
                 'ACS':'2018–22 five-year','RUCC':'2023','physicians':'2022 state-level all MDs'}
    }


if __name__=='__main__':
    result = prepare()
    (PUBLIC/'county_data.json').write_text(json.dumps(result,allow_nan=False,separators=(',',':')))
    (PUBLIC/'context-audit.json').write_text(json.dumps(audit(result),indent=2,ensure_ascii=False)+'\n')
