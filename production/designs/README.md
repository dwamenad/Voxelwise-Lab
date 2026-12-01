# Reusable FEAT designs

These design files target FSL 6.0.7.22 and are production checkpoints for the live Neurodesk walkthroughs. They are adapted from the official FSL 6.0 first-level `design.fsf` format and populated with the verified course inputs in `../metadata/feat-run-specs.yaml`.

## Files

- `sequence-pilot.fsf`: ds005085/sub-10015 shared-reward model used in walkthroughs 2–12.
- `guided-capstone.fsf`: ds000157/sub-01 passive-image-viewing model used in walkthrough 13.

## Required validation

Run these commands inside the approved FSL 6.0.7.22 Neurodesk environment:

```bash
cd ~/Voxelwise-Walkthroughs/designs
feat_model sequence-pilot
feat_model guided-capstone
```

Both commands must create `.mat`, `.con`, `.png`, and `_cov.png` files without errors. Inspect each design image and verify EV names, timing shapes, and all contrast rows.

The corrected `sequence-pilot.fsf` completed a full Neurodesk FEAT run on 2026-08-11 with 515 output files, zero FEAT report error matches, all five cope/z-stat outputs, and visually checked registration and Left > Right activation renders. The historical version 1 capstone run and the separate version 2 run are recorded in `../metadata/feat-run-specs.yaml`. Use the version 2 design when recording walkthrough 13.

Before a real run, load the `.fsf` through the FEAT GUI and visually verify every tab. This protects against path, environment, or FEAT-version changes that a text review may miss. Run to a new output path only after the GUI and design-matrix checks pass.

## Capstone release review

Check `labs/feat-capstone/acquisition.json` against the pinned dataset before approving a replacement bundle. Run the archive from a fresh FSL 6.0.7.22 Neurodesk workspace, confirm both contrast rows and all required artifacts, and review the report with a neuroimaging reviewer. Record the result under the corresponding bundle version in the run metadata.

Copy the completed `.feat/design.png` to `public/labs/feat-capstone-design.png`. In a Python environment with nibabel, numpy, Pillow 10.1 or later, and SciPy, regenerate the matched registration examples:

```bash
python3 scripts/render-feat-capstone-qc.py /path/to/first_model.feat public/labs
```

The learner pilot uses a fresh Neurodesk session and the lesson alone. Observe whether first-time learners can access the right FSL terminal, place and unpack the ZIP, find the saved design and report, and save a justified QC decision. Record elapsed time and where each learner needs help before revising the lesson estimate.

## Recording checkpoints

Use copies of these files for partial lesson states. Do not edit source imaging data or the validated timing files to demonstrate failures. Fault examples belong in `~/Voxelwise-Walkthroughs/fault-examples` and must be derived copies with visibly different filenames.

The Opening FEAT review video remains the gate for recording walkthroughs 2–13. Preparing or validating the designs does not waive that gate.
