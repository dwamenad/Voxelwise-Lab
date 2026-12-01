# FSL 301 first-level FEAT lab

Open **FSL 6.0.7.22** in Neurodesk Play, Neurodesk EDU, or your institutional environment. First-time Play access in the US and Europe requires approval. In Neurodesk, open a terminal inside the FSL application so the FSL tools and standard templates are available.

Download and extract the lab bundle. In the extracted folder run:

```bash
python3 prepare.py
```

Use Python 3.8 or later. The script downloads about 63 MB of public OpenNeuro inputs and verifies the pinned checksums, then stages the design in `~/voxelwise-feat-capstone`. To use persistent storage or a separate run directory, pass `--workspace /your/persistent/path/feat-capstone` with a path without spaces. Keep room for FEAT outputs as well as the input download.

## Before running

- The script prints a BOLD header of 64 × 64 × 30 × 375 and a TR of 1.6 seconds. The design drops zero volumes at this stage.
- Open `T1w_brain.nii.gz` over `data/sub-01_T1w.nii.gz` in FSLEyes. Check for clipped brain tissue or retained non-brain tissue in several planes.
- Open `first_model.png` and review `first_model.con`. The three EVs are Break, Food, and Nonfood. The contrast rows are `0 1 -1` and `0 -1 1`.
- Load `first_model.fsf` in the FEAT GUI to verify the tabs. The settings are specific to this teaching run. Use the lab lesson’s physiology, timing, preprocessing, and registration checks before applying them elsewhere.

To run, use the command printed by the script, or press **Go** in FEAT after reviewing the design. Give it time to finish and avoid launching the same output directory twice.

## Compare your output

Open `first_model.feat/report.html`. Check the report and motion first, registration second, then model and results. A successful teaching run should contain:

```text
first_model.feat/
  report.html
  report_poststats.html
  design.mat
  design.con
  reg/example_func2highres.png
  reg/example_func2standard.png
  stats/cope1.nii.gz
  stats/cope2.nii.gz
  stats/zstat1.nii.gz
  stats/zstat2.nii.gz
```

Review the cortical edge, ventricles, cerebellum, and coverage in all three planes. Record **Pass**, **Concern**, or **Fail** with the file, view, and visible evidence that justify it. Then describe what contrast 1 estimates and how its cope differs from its z-statistic. The historical Neurodesk reference run produced both contrast output pairs. Numerical agreement depends on the software build and settings.

## Data and provenance

OpenNeuro [ds000157 v1.0.1](https://openneuro.org/datasets/ds000157/versions/1.0.1), participant `sub-01`, task `passiveimageviewing`, CC0. The two NIfTI downloads match the byte sizes and MD5 hashes stored in the v1.0.1 Git-annex pointers. The three timing files come from that release’s events TSV, with one unit-height event per row. The template adapts the project’s previously completed Neurodesk run, recorded in [the reference run metadata](https://github.com/dwamenad/Voxelwise-Lab/blob/main/production/metadata/feat-run-specs.yaml).
