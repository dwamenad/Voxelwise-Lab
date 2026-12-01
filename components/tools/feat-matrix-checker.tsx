"use client";

import { useState } from "react";
import { analyzeDesign, isContrastEstimable } from "@/lib/tools/design-matrix";
import { parseContrastVector, parseFeatMatrix } from "@/lib/tools/feat-inputs";

type Check = { observations: number; rank: number; weights: number[]; estimable: boolean; balanced: boolean };

export function FeatMatrixChecker() {
  const [data, setData] = useState("");
  const [vector, setVector] = useState("[1 -1 0]");
  const [check, setCheck] = useState<Check>();
  const [error, setError] = useState("");
  return <section className="lab-tool" id="feat-matrix-checker">
    <h2>Check my FEAT design</h2>
    <p>Paste the contents of <code>design.mat</code> or numeric rows, then enter the contrast weights in design-column order.</p>
    <form onSubmit={(event) => {
      event.preventDefault();
      try {
        const columns = parseFeatMatrix(data);
        const weights = parseContrastVector(vector, columns.length);
        const design = analyzeDesign(columns);
        const scale = Math.max(...weights.map(Math.abs));
        const relativeSum = weights.reduce((total, value) => total + value / scale, 0);
        setCheck({ observations: columns[0].length, rank: design.rank, weights, estimable: isContrastEstimable(weights, design), balanced: Math.abs(relativeSum) < 1e-8 });
        setError("");
      } catch (error) {
        setCheck(undefined);
        setError((error as Error).message);
      }
    }}>
      <label>FEAT design matrix<textarea value={data} onChange={(event) => { setData(event.target.value); setCheck(undefined); }} maxLength={500000} rows={7} spellCheck={false} /></label>
      <label>Contrast vector<input type="text" value={vector} onChange={(event) => { setVector(event.target.value); setCheck(undefined); }} /></label>
      <div className="flex flex-wrap gap-3"><button type="submit" className="button button--acid">Check contrast</button>
        <button type="button" className="button button--outline" onClick={() => {
          setData("/NumWaves 3\n/NumPoints 4\n/Matrix\n0 0 1\n1 1 1\n0 0 1\n1 1 1"); setVector("[1 -1 0]"); setCheck(undefined); setError("");
        }}>Load dependent-column example</button></div>
    </form>
    {error && <p role="alert">{error}</p>}
    {check && <div className="lab-tool__output" role="status">
      <p>Design rank {check.rank} of {check.weights.length}. {check.estimable ? "Contrast is estimable." : "Contrast is non-estimable."}</p>
      <p>{check.observations} observations · {check.observations - check.rank} nominal residual degrees of freedom (rows minus rank).</p>
      {check.observations === check.rank && <p className="text-[var(--warning)]">This is a saturated design. It leaves no residual degrees of freedom for estimating residual variance.</p>}
      <p>{check.balanced ? "The weights sum to zero." : "The weights do not sum to zero. Check whether a mean effect or unequal group weighting is intended."}</p>
      <ol className="contrast-weights" aria-label="Contrast weights">{check.weights.map((weight, index) => <li key={index} data-sign={Math.sign(weight)}>
        <span>EV {index + 1}</span><strong>{weight}</strong>
      </li>)}</ol>
    </div>}
  </section>;
}
