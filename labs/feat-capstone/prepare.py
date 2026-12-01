#!/usr/bin/env python3
"""Prepare the pinned ds000157 run and verify the FEAT model without launching it."""

import argparse
import hashlib
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

BUNDLE = Path(__file__).resolve().parent
DATASET = "https://s3.amazonaws.com/openneuro.org/ds000157"
INPUTS = {
    "sub-01/anat/sub-01_T1w.nii.gz": "52d2cb0331295764e59ff35c9063e8440bb8efd15918c33e3354c3b72d5eb058",
    "sub-01/func/sub-01_task-passiveimageviewing_bold.nii.gz": "c744d9309d29211b88fc8ed1f03126e14e5f94e355a9236a5e973d3071e8294f",
}


def checksum(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def fetch_inputs(data):
    paths = []
    for relative, digest in INPUTS.items():
        destination = data / Path(relative).name
        if destination.exists():
            if checksum(destination) != digest:
                raise ValueError(f"Checksum mismatch in {destination}. Move the file aside and retry.")
        else:
            print(f"Downloading {destination.name} from OpenNeuro…", flush=True)
            with tempfile.TemporaryDirectory(dir=data) as temporary:
                download = Path(temporary) / destination.name
                subprocess.run([
                    "curl", "--fail", "--silent", "--show-error", "--location", "--proto", "=https", "--retry", "2",
                    "--output", str(download), f"{DATASET}/{relative}",
                ], check=True)
                if checksum(download) != digest:
                    raise ValueError(f"The download checksum differs from ds000157 v1.0.1: {destination.name}")
                download.replace(destination)
        paths.append(destination)
    return paths


def fsl_value(path, name):
    return subprocess.check_output(["fslval", str(path), name], text=True).strip()


def prepare(workspace):
    for command in ("curl", "fslval", "bet", "feat_model", "feat"):
        if shutil.which(command) is None:
            raise ValueError(f"Cannot find {command}. Open the terminal inside FSL in Neurodesk.")
    fsl_dir = os.environ.get("FSLDIR")
    if not fsl_dir:
        raise ValueError("FSLDIR is unset. Open the FSL terminal in Neurodesk.")
    standard = Path(fsl_dir) / "data/standard/MNI152_T1_2mm_brain.nii.gz"
    if not standard.is_file():
        raise ValueError(f"Cannot find the FSL standard brain at {standard}.")
    # FEAT's shell scripts expect paths without whitespace or shell metacharacters.
    if not all(re.fullmatch(r"[A-Za-z0-9_./-]+", str(path)) for path in (workspace, standard)):
        raise ValueError("Choose a workspace and FSL installation path using letters, numbers, underscores, dashes, or periods.")
    data = workspace / "data"
    data.mkdir(parents=True, exist_ok=True)
    output = workspace / "first_model.feat"
    if output.exists() or output.is_symlink():
        raise ValueError(f"{output} already exists. Choose a new --workspace to run again.")

    if (workspace / "first_model.fsf").exists():
        raise ValueError(f"{workspace} is already prepared. Use its design or choose a new --workspace.")

    print(f"Preparing FEAT capstone in {workspace}", flush=True)
    structural, bold = fetch_inputs(data)
    dimensions = [int(fsl_value(bold, key)) for key in ("dim1", "dim2", "dim3", "dim4")]
    tr = float(fsl_value(bold, "pixdim4"))
    if dimensions != [64, 64, 30, 375] or abs(tr - 1.6) > 0.001:
        raise ValueError(f"Unexpected BOLD header: {dimensions}, TR {tr} s.")

    env = {**os.environ, "FSLOUTPUTTYPE": "NIFTI_GZ"}
    # Stage all generated inputs and validate the exact design before publishing the files.
    with tempfile.TemporaryDirectory(dir=workspace, prefix="prepare-") as temporary:
        staged = Path(temporary)
        brain = staged / "T1w_brain.nii.gz"
        subprocess.run(["bet", str(structural), str(brain), "-R"], env=env, check=True)
        if not brain.is_file():
            raise ValueError("BET did not create the skull-stripped structural image.")

        substitutions = {
            "OUTPUT": output.with_suffix(""),
            "STANDARD": standard,
            "BOLD": bold,
            "T1_BRAIN": brain,
            **{name.upper(): staged / f"{name}.txt" for name in ("break", "food", "nonfood")},
        }
        for name in ("break", "food", "nonfood"):
            shutil.copyfile(BUNDLE / "timing" / f"{name}.txt", staged / f"{name}.txt")
        template = (BUNDLE / "capstone.fsf.in").read_text()
        design = template
        for token, path in substitutions.items():
            marker = f"@{token}@"
            if design.count(marker) != 1:
                raise ValueError(f"The bundled FEAT template has an invalid {marker} field.")
            design = design.replace(marker, str(path))
        (staged / "first_model.fsf").write_text(design)
        subprocess.run(["feat_model", "first_model"], cwd=staged, env=env, check=True)
        for name in ("first_model.mat", "first_model.con", "first_model.png", "first_model_cov.png"):
            if not (staged / name).is_file():
                raise ValueError(f"FEAT model validation did not create {name}.")
        _, _, matrix = (staged / "first_model.con").read_text().partition("/Matrix")
        contrasts = [tuple(map(float, row.split())) for row in matrix.splitlines() if row.strip()]
        # FEAT interleaves each task EV with its temporal derivative.
        if contrasts != [(0, 0, 1, 0, -1, 0), (0, 0, -1, 0, 1, 0)]:
            raise ValueError("FEAT model validation produced unexpected contrast weights.")

        for name in ("T1w_brain.nii.gz", "break.txt", "food.txt", "nonfood.txt",
                     "first_model.mat", "first_model.con", "first_model.png", "first_model_cov.png"):
            (staged / name).replace(workspace / name)
        (staged / "first_model.fsf").write_text(design.replace(str(staged) + "/", str(workspace) + "/"))
        (staged / "first_model.fsf").replace(workspace / "first_model.fsf")
    print(f"Confirmed BOLD: {dimensions}, TR {tr:g} s.")
    print("Version 2 design: all 375 stored volumes, unshifted event onsets, slice-timing correction off.")
    print(f"Review {workspace / 'first_model.png'} and T1w_brain.nii.gz, then run:")
    print(f"cd {workspace} && feat first_model.fsf")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, default=Path.home() / "voxelwise-feat-capstone-v2")
    args = parser.parse_args()
    try:
        prepare(args.workspace.expanduser().resolve())
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"Could not prepare the FEAT lab: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
