"""Produce a small offline kit with every annual summary and three daily examples."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from study import PUBLIC, ROOT

HERE = Path(__file__).resolve().parent
INSTRUCTIONS = """# US-SEER · pm25-v1

From this extracted directory run the following offline command using Python 3.10 or later.

```sh
python3 research/exposure/verify.py --compact
```

This recomputes the national result from all annual summaries and verifies daily statistics
for the three illustrative counties. The complete daily archive lives in the source repository.

- [Research note with figures](public/study/methods.md)
- [Protocol](public/study/protocol.md)
- [Data dictionary](public/study/dictionary.md)
- [Instructions and live CDC checks](research/exposure/README.md)
- [Analysis log](research/exposure/RESEARCH_LOG.md)

Centers for Disease Control and Prevention. National Environmental Public Health Tracking Network.
[EPA Downscaler predictions](https://data.cdc.gov/d/53mz-4zqd). Accessed December 25, 2026.
Statistical reporting and analysis only. Interpretations are independent of CDC and EPA.
"""


def add(z, name, data):
    info = ZipInfo(name, date_time=(2026, 12, 25, 0, 0, 0))
    info.external_attr = 0o100644 << 16
    z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)


def main():
    files = [PUBLIC / "checksums.sha256"]
    for entry in files[0].read_text().splitlines():
        path = PUBLIC / entry.split("  ", 1)[1]
        if not path.resolve().is_relative_to(PUBLIC):
            raise ValueError("Unexpected checksum path")
        files.append(path)
    files.extend(PUBLIC / f"daily/{f}.json" for f in ("06039", "32003", "32031"))
    for pattern in ("*.py", "*.md", "requirements.txt", "fixtures/synthetic.csv"):
        files.extend(HERE.glob(pattern))
    target = PUBLIC / "reproduce.zip"
    with ZipFile(target, "w") as archive:
        add(archive, "README.md", INSTRUCTIONS.encode("utf-8"))
        for path in sorted(files):
            add(archive, path.relative_to(ROOT).as_posix(), path.read_bytes())
    print(f"{target} · {target.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
