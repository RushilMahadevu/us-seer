"""Check tracked release boundaries. Never print credential matches."""
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
files = subprocess.check_output(['git','ls-files','-z'], cwd=ROOT).decode().split('\0')
blocked = ('data_pipeline/data/', 'paper_research/', 'public/earth-prize/', 'public/earth-images/',
           'public/US-SEER.mp4','public/data/causal_estimates.json',
           'public/data/spatial_econometrics_results.json','COLLEGE_APP_STRATEGY.md','CAC_STRATEGY.md')
sensitive = re.compile(rb"""(?:api[_-]?key|secret|password|token)\s*[:=]\s*["']?[\w-]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:ghp_|github_pat_)[\w]{30,}|AKIA[A-Z\d]{16}""", re.I)
problems = []
for name in files:
    if not name:
        continue
    path = ROOT/name
    if name.startswith(blocked) or path.name.startswith('.env') or '.cache' in path.parts:
        problems.append(name)
    elif path.suffix in {'.py','.ts','.tsx','.js','.json','.mjs','.md','.yaml','.yml','.env','.txt'}:
        if sensitive.search(path.read_bytes()):
            problems.append(name)
if problems:
    print("Review restricted files or credential patterns in", *problems, sep="\n", file=sys.stderr)
    sys.exit(1)
print("No blocked paths or matching literal credential patterns in the tracked release.")
