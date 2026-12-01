export interface QCExample {
  title: string;
  image: string;
  expected: string;
  artifact: string;
  criteria: string[];
  source: string;
  assetPrefix?: string;
  question?: { prompt: string; options: string[]; correct: number };
}

const capstoneRegistration: QCExample = {
  title: "Compare functional-to-structural alignment",
  image: "registration",
  assetPrefix: "/labs/feat-capstone-registration",
  expected: "The orange functional image is aligned to the skull-stripped T1. The functional acquisition covers less anatomy in the inferior slices. Judge alignment in regions covered by both images.",
  artifact: "The orange functional image is deliberately shifted. The coronal and axial panels show exposed anatomy on one side and orange signal extending beyond the brain on the other.",
  criteria: ["I compared the functional and structural images in all three planes.", "I checked the cortical boundary and internal anatomy within the acquired field of view."],
  source: "Matched ds000157 v1.0.1 sub-01 slices from the prepared FEAT run. The artifact is a simulated translation of the functional overlay.",
  question: {
    prompt: "Switch to Artifact. Which visual cue suggests a translation?",
    options: ["The orange boundary consistently leaves anatomy exposed on one side and extends outside it on the other.",
      "The functional image does not cover the entire inferior T1.",
      "The orange overlay is darker than the anatomical image."],
    correct: 0,
  },
};

export const visualQC: Record<string, QCExample> = {
  "complete-guided-analysis": capstoneRegistration,
  "inspecting-registration": capstoneRegistration,
  "brain-extraction": {
    title: "Inspect the brain extraction boundary",
    image: "extraction",
    expected: "The teaching outline follows the brain boundary and retains frontal and inferior tissue.",
    artifact: "The enlarged outline includes tissue outside the brain. Review the skull base and orbits in neighboring slices.",
    criteria: ["I checked the brain boundary across several slices.", "I checked for removed brain tissue and retained non-brain tissue."],
    source: "Illustrative mask outlines on a TUBRIC FEAT example slice.",
    question: {
      prompt: "Switch to Artifact. What makes the outline a poor extraction boundary?",
      options: ["It is drawn in color.", "It includes tissue outside the brain.", "It follows the cortical boundary."],
      correct: 1,
    },
  },
  "inspecting-design-matrix": {
    title: "Look for dependent design columns",
    image: "matrix",
    expected: "The two task predictors vary independently in this synthetic example.",
    artifact: "EV 1 and EV 2 are identical. Their separate effects and the contrast [1, −1, 0] are unidentifiable.",
    criteria: ["I checked for flat and duplicated predictors.", "I verified that the contrast is estimable for my design."],
    source: "Synthetic design matrices with matched display scaling.",
    question: {
      prompt: "Switch to Artifact. Which pair makes the separate contrast unidentifiable?",
      options: ["EV 1 and the nuisance column", "EV 2 and the nuisance column", "EV 1 and EV 2"],
      correct: 2,
    },
  },
  "interpreting-components": {
    title: "Review the component map and time course together",
    image: "ica",
    expected: "This schematic component has a plausible spatial pattern and a relatively smooth time course.",
    artifact: "Edge activity and sharp transitions suggest motion. Consider the spatial map, time course, and spectrum together before classifying a real component.",
    criteria: ["I checked the spatial map for edge, vessel, and ventricle patterns.", "I reviewed the time course and spectrum before classifying the component."],
    source: "Synthetic component overlays and traces on a TUBRIC example slice.",
    question: {
      prompt: "Switch to Artifact. Which combination is consistent with motion?",
      options: ["Edge activity and abrupt changes in the time course", "A smooth time course alone", "The color of the overlay alone"],
      correct: 0,
    },
  },
};
