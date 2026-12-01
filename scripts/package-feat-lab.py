#!/usr/bin/env python3
"""Generate or verify the checked-in learner archive."""

import argparse
import io
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "labs/feat-capstone"
DESTINATION = ROOT / "public/labs/feat-capstone.zip"
FILES = (
    "README.md", "prepare.py", "capstone.fsf.in", "events.tsv",
    "timing/break.txt", "timing/food.txt", "timing/nonfood.txt",
)


def archive():
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as bundle:
        for name in FILES:
            entry = zipfile.ZipInfo(f"feat-capstone/{name}")
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, (SOURCE / name).read_bytes())
    return data.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    contents = archive()
    if args.check:
        if not DESTINATION.is_file() or DESTINATION.read_bytes() != contents:
            parser.exit(1, "The lab archive is stale. Run python3 scripts/package-feat-lab.py.\n")
    else:
        DESTINATION.parent.mkdir(parents=True, exist_ok=True)
        DESTINATION.write_bytes(contents)


if __name__ == "__main__":
    main()
