"""Build the standalone, allow-listed Nevada reproduction download."""
from hashlib import sha256
from io import BytesIO
import zipfile

from monitors import HERE, OUT, COUNTIES, YEARS

README = """US-SEER · Nevada PM2.5 monitor comparison · nv-monitor-v1

Extract the entire archive. From the extracted directory run

    python3 research/validation/monitors.py

Use Python 3.10 or later. No packages or API credentials are needed. The first
run needs internet access for EPA AirData and CDC Tracking / EPA Downscaler.
Allow about 40 MB for the source cache in research/validation/.cache. Original
federal source files are not included. To verify newer source files, move the
cache aside first. Review any mismatch against the recorded EPA checksums.
Do not use --write unless intentionally generating a new release.

Read public/validation/methods.md for site eligibility, source links, data
limitations and all ten county-years. Site measurements may have contributed
to the model, so this comparison cannot establish independent accuracy.

The daily JSON arrays list date, modeled county mean, mean across reporting
sites, number of reporting sites, modeled top-ten flag and observed top-ten
flag. Both concentration fields use micrograms per cubic meter. Preserve leading
zeros in geographic identifiers when opening CSV files.

SHA256SUMS lists every other file in this archive. From the extracted directory,
shasum -a 256 -c SHA256SUMS verifies file integrity without network access.
"""


def contents():
    files = {"README.txt": README.encode()}
    inputs = [HERE / "monitors.py", HERE / "MONITOR-PROTOCOL.md",
              OUT / "methods.md", OUT / "monitors.json", OUT / "paired-days.csv", OUT / "sites.csv"]
    for fips in COUNTIES:
        for year in YEARS:
            inputs.extend(OUT / f"{fips}-{year}.{ext}" for ext in ("json", "svg"))
    for path in inputs:
        files[path.relative_to(HERE.parents[1]).as_posix()] = path.read_bytes()
    files["SHA256SUMS"] = "".join(f"{sha256(raw).hexdigest()}  {name}\n"
                                   for name, raw in sorted(files.items())).encode()
    return files


def build():
    buffer = BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, raw in sorted(contents().items()):
            entry = zipfile.ZipInfo(name, date_time=(2026, 12, 25, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, raw, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    (OUT / "reproduce.zip").write_bytes(buffer.getvalue())


if __name__ == "__main__":
    build()
