export interface QCExample {
  title: string;
  image: string;
  expected: string;
  artifact: string;
  criteria: string[];
  source: string;
}

export const visualQC: Record<string, QCExample> = {
  "brain-extraction": {
    title: "Inspect the brain extraction boundary",
    image: "extraction",
    expected: "The teaching outline follows the brain boundary and retains frontal and inferior tissue.",
    artifact: "The enlarged outline includes tissue outside the brain. Review the skull base and orbits in neighboring slices.",
    criteria: ["I checked the brain boundary across several slices.", "I checked for removed brain tissue and retained non-brain tissue."],
    source: "Illustrative mask outlines on a TUBRIC FEAT example slice.",
  },
  "inspecting-registration": {
    title: "Compare functional-to-structural alignment",
    image: "registration",
    expected: "The FEAT overlay follows the visible cortical and internal anatomical boundaries in these sagittal views.",
    artifact: "A deliberately shifted overlay misses the cortical outline and internal landmarks. Review all planes before accepting the transform.",
    criteria: ["I compared the cortical outline and internal landmarks.", "I checked additional slices and planes for shift, clipping, or distortion."],
    source: "TUBRIC FEAT example. The artifact view uses a simulated overlay shift.",
  },
  "inspecting-design-matrix": {
    title: "Look for dependent design columns",
    image: "matrix",
    expected: "The two task predictors vary independently in this synthetic example.",
    artifact: "EV 1 and EV 2 are identical. Their separate effects and the contrast [1, −1, 0] are unidentifiable.",
    criteria: ["I checked for flat and duplicated predictors.", "I verified that the contrast is estimable for my design."],
    source: "Synthetic design matrices with matched display scaling.",
  },
  "interpreting-components": {
    title: "Review the component map and time course together",
    image: "ica",
    expected: "This schematic component has a plausible spatial pattern and a relatively smooth time course.",
    artifact: "Edge activity and sharp transitions suggest motion. Consider the spatial map, time course, and spectrum together before classifying a real component.",
    criteria: ["I checked the spatial map for edge, vessel, and ventricle patterns.", "I reviewed the time course and spectrum before classifying the component."],
    source: "Synthetic component overlays and traces on a TUBRIC example slice.",
  },
};
