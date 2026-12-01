"use client";

import { useState } from "react";
import { FSLCommandBlock } from "@/components/lesson/fsl-command-block";
import { workdirArgument } from "@/lib/tools/shell-arguments";

type Mode = "threshold" | "sphere" | "cluster";
const defaultInputs: Record<Mode, string> = {
  threshold: "zstat1.nii.gz",
  sphere: "reference_3d.nii.gz",
  cluster: "cluster_index.nii.gz",
};

function imageArgument(value: string): string {
  return workdirArgument(value.startsWith("-") ? "./" + value : value);
}

export function MaskBuilder() {
  const [mode, setMode] = useState<Mode>("threshold");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("roi_mask.nii.gz");
  const [threshold, setThreshold] = useState("2.3");
  const [cluster, setCluster] = useState("1");
  const [center, setCenter] = useState(["45", "54", "36"]);
  const [radius, setRadius] = useState("6");
  const [command, setCommand] = useState("");
  const [error, setError] = useState("");

  return <section className="lab-tool" id="mask-builder">
    <h2>fslmaths threshold and mask builder</h2>
    <p>Generate commands for a positive threshold, a spherical ROI, or a label in an existing cluster-index image.</p>
    <form onChange={() => { setCommand(""); setError(""); }} onSubmit={(event) => {
      event.preventDefault();
      const source = input.trim() || defaultInputs[mode];
      const destination = output.trim();
      if (!destination || destination.replace(/^\.\//, "").replace(/\.nii(?:\.gz)?$/, "") === source.replace(/^\.\//, "").replace(/\.nii(?:\.gz)?$/, "")) {
        setError("Choose a distinct output filename to keep the input image intact.");
        return;
      }
      let operations: string;
      if (mode === "sphere") {
        if (!center.every((value) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)))
          || !radius.trim() || !Number.isFinite(Number(radius)) || Number(radius) <= 0) {
          setError("Enter three non-negative voxel indices and a positive radius in millimeters.");
          return;
        }
        operations = `-mul 0 -add 1 -roi ${center.map((value) => `${Number(value)} 1`).join(" ")} 0 1 -kernel sphere ${Number(radius)} -fmean -bin`;
      } else if (mode === "cluster") {
        if (!/^\d+$/.test(cluster) || !Number.isSafeInteger(Number(cluster)) || Number(cluster) < 1) {
          setError("Enter a positive integer cluster label.");
          return;
        }
        operations = `-thr ${Number(cluster)} -uthr ${Number(cluster)} -bin`;
      } else {
        if (!threshold.trim() || !Number.isFinite(Number(threshold)) || Number(threshold) < 0) {
          setError("Enter a non-negative numeric threshold.");
          return;
        }
        operations = `-thr ${Number(threshold)} -bin`;
      }
      setCommand(`fslmaths ${imageArgument(source)} ${operations} ${imageArgument(destination)}`);
    }}>
      <label>Mask operation<select value={mode} onChange={(event) => { setMode(event.target.value as Mode); setInput(""); }}>
        <option value="threshold">Positive threshold mask</option>
        <option value="sphere">Spherical ROI</option>
        <option value="cluster">Select a cluster label</option>
      </select></label>
      <div className="lab-tool__fields">
        <label>{mode === "cluster" ? "Cluster-index image" : mode === "sphere" ? "3D reference image" : "Input image"}<input value={input} placeholder={defaultInputs[mode]} onChange={(event) => setInput(event.target.value)} /></label>
        <label>Output mask<input value={output} onChange={(event) => setOutput(event.target.value)} required /></label>
      </div>
      {mode === "threshold" && <label>Lower threshold<input type="number" step="any" min="0" value={threshold} onChange={(event) => setThreshold(event.target.value)} required /></label>}
      {mode === "cluster" && <label>Cluster label<input type="number" min="1" step="1" value={cluster} onChange={(event) => setCluster(event.target.value)} required /></label>}
      {mode === "sphere" && <div className="lab-tool__fields">
        {["X", "Y", "Z"].map((axis, index) => <label key={axis}>{axis} voxel index<input type="number" min="0" step="1" value={center[index]} required
          onChange={(event) => setCenter(center.map((value, item) => item === index ? event.target.value : value))} /></label>)}
        <label>Radius (mm)<input type="number" min="0" step="any" value={radius} onChange={(event) => setRadius(event.target.value)} required /></label>
      </div>}
      <button type="submit" className="button button--acid">Build mask command</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {command && <div className="lab-tool__output">
      <FSLCommandBlock command={command} directory="" explanation={mode === "sphere"
        ? "Confirm the center is in bounds for the reference voxel grid and inspect the resulting sphere in FSLEyes."
        : "Inspect the resulting binary mask in FSLEyes before using it for extraction."} />
    </div>}
  </section>;
}
