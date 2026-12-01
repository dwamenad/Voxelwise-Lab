# FSL 301 first-level FEAT lab · version 2 teaching preview

Use this preview for self-guided practice. Independent neuroimaging review and a first-time learner pilot are pending before assigned coursework.

Open **FSL 6.0.7.22** in Neurodesk Play, Neurodesk EDU, or your institutional environment. First-time Play access in the US and Europe requires approval. In Neurodesk, open a terminal inside the FSL application so the FSL tools and standard templates are available.

Download the ZIP on your computer. In Neurodesk's file browser, upload it to a persistent workspace and extract it there. Open the terminal from the FSL application and change into the extracted `feat-capstone` folder. Then run:

```bash
python3 prepare.py
```

Use Python 3.8 or later. The script downloads about 63 MB of public OpenNeuro inputs and verifies the pinned checksums, then stages the design in `~/voxelwise-feat-capstone-v2`. To use persistent storage or a separate run directory, pass `--workspace /your/persistent/path/feat-capstone` with a path without spaces. Keep room for FEAT outputs as well as the input download. If a download or preparation step fails, read the first error and retry in the same workspace after resolving it. Use a fresh workspace if a prepared design or FEAT output already exists.

## Before running

- The script prints a BOLD header of 64 × 64 × 30 × 375 and a TR of 1.6 seconds. Check that FEAT retains all stored volumes and has slice-timing correction set to **None**.
- Open `T1w_brain.nii.gz` over `data/sub-01_T1w.nii.gz` in FSLEyes. Check for clipped brain tissue or retained non-brain tissue in several planes.
- Open `first_model.png` and review `first_model.con`. The original EVs are Break, Food, and Nonfood. The original contrast rows are `0 1 -1` and `0 -1 1`. FEAT places each temporal derivative after its original EV, giving real contrast rows `0 0 1 0 -1 0` and `0 0 -1 0 1 0`.
- Load `first_model.fsf` in the FEAT GUI to verify the tabs. The settings are specific to this teaching run. Use the lab lesson’s physiology, timing, preprocessing, and registration checks before applying them elsewhere.

To run, use the command printed by the script, or press **Go** in FEAT after reviewing the design. Give it time to finish and avoid launching the same output directory twice.

## Compare your output

Use the Neurodesk file browser to open `first_model.feat/report.html` in a web browser. If the file preview cannot render the report, copy the entire `first_model.feat` directory to your desktop and open `report.html` there so its figures and links resolve. Check the report and motion first, registration second, then model and results. A successful teaching run should contain:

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

Review the cortical edge, ventricles, cerebellum, and coverage in all three planes. Record **Pass**, **Concern**, or **Fail** with the file, view, and visible evidence that justify it. Then describe what contrast 1 estimates and how its cope differs from its z-statistic. Use the version 2 lesson design and registration examples for comparison. The historical walkthrough shows where to find the FEAT report sections. Numerical agreement depends on the software build and settings.

## Data and provenance

OpenNeuro [ds000157 v1.0.1](https://openneuro.org/datasets/ds000157/versions/1.0.1), participant `sub-01`, task `passiveimageviewing`, CC0. The two NIfTI downloads match the byte sizes and MD5 hashes stored in the v1.0.1 Git-annex pointers. The three timing files come from that release’s events TSV, with one unit-height event per row. The bundle's `acquisition.json` records these decisions:

- The [pinned dataset README](https://github.com/OpenNeuroDatasets/ds000157/blob/2b022cfec06ac5a3f47c7da487c00fec36679947/README) says the acquisition was interleaved. The release does not identify the exact order or release slice timings. Version 2 omits slice-timing correction and adds a temporal derivative to each original EV, following the [FEAT user guide](https://fsl.fmrib.ox.ac.uk/fsl/docs/task_fmri/feat/user_guide.html).
- The README describes 370 task volumes and five extra volumes in some runs. It does not locate the extra volumes. This teaching run retains all 375 stored volumes and uses the published BIDS onsets without an additional shift. BIDS defines onset relative to the first volume stored in the image. Scanner trigger alignment was not independently verified. See the [BIDS events specification](https://bids-specification.readthedocs.io/en/stable/modality-agnostic-files/events.html).
- The version 1 design applied Regular down correction. For an earlier download, use version 2 and a fresh workspace. Review the analysis against acquisition records before reusing these settings in research.
