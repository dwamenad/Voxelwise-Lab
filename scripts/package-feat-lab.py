#!/usr/bin/env python3
"""Generate or verify the checked-in learner archive."""

import argparse
import csv
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "labs/feat-capstone"
ACQUISITION = json.loads((SOURCE / "acquisition.json").read_text())
DESTINATION = ROOT / f"public/labs/feat-capstone-v{ACQUISITION['bundle_version']}.zip"
FILES = (
    "README.md", "acquisition.json", "prepare.py", "capstone.fsf.in", "events.tsv",
    "timing/break.txt", "timing/food.txt", "timing/nonfood.txt",
)


def verify_acquisition():
    expected_settings = {
        "tr": float(ACQUISITION["tr_seconds"]),
        "npts": ACQUISITION["volumes_in_file"],
        "ndelete": ACQUISITION["volumes_deleted"],
        "st": 0,
        "evs_real": 6,
        **{f"deriv_yn{index}": 1 for index in range(1, 4)},
    }
    if (
        ACQUISITION["exact_slice_order"] is not None
        or ACQUISITION["slice_timing_correction"] != "off"
        or ACQUISITION["location_of_extra_volumes"] is not None
        or ACQUISITION["volumes_deleted"] != 0
    ):
        raise SystemExit("Review the acquisition evidence and update the capstone checks before changing timing or volume handling.")
    for design in (SOURCE / "capstone.fsf.in", ROOT / "production/designs/guided-capstone.fsf"):
        settings = dict(re.findall(r"^set fmri\(([^)]+)\) (.+)$", design.read_text(), re.MULTILINE))
        for key, expected in expected_settings.items():
            if float(settings.get(key, "nan")) != expected:
                raise SystemExit(f"{design.name} has an unexpected fmri({key}); check acquisition.json.")
        if [settings.get(f"evtitle{i}") for i in range(1, 4)] != [
            f'"{name}"' for name in ACQUISITION["temporal_derivatives"]
        ]:
            raise SystemExit(f"{design.name} has unexpected EV labels or order.")

    events = SOURCE / "events.tsv"
    if hashlib.sha256(events.read_bytes()).hexdigest() != ACQUISITION["events_sha256"]:
        raise SystemExit("The BIDS events no longer match the pinned acquisition record.")
    timing = {name: [] for name in ("break", "food", "nonfood")}
    with events.open(newline="") as source:
        for event in csv.DictReader(source, delimiter="\t"):
            timing[event["trial_type"]].append((float(event["onset"]), float(event["duration"]), 1.0))
    for name, expected in timing.items():
        actual = [tuple(map(float, row.split())) for row in (SOURCE / "timing" / f"{name}.txt").read_text().splitlines() if row.strip()]
        if actual != expected:
            raise SystemExit(f"{name}.txt no longer matches the unshifted BIDS events.")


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
    verify_acquisition()
    contents = archive()
    if args.check:
        if not DESTINATION.is_file() or DESTINATION.read_bytes() != contents:
            parser.exit(1, "The lab archive is stale. Run python3 scripts/package-feat-lab.py.\n")
    else:
        DESTINATION.parent.mkdir(parents=True, exist_ok=True)
        DESTINATION.write_bytes(contents)


if __name__ == "__main__":
    main()
