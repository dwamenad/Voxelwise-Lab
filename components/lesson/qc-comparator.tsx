"use client";

import Image from "next/image";
import { useState } from "react";
import type { QCExample } from "@/lib/content/visual-qc";

export function QCComparator({ example, onVerified }: { example: QCExample; onVerified: (verified: boolean) => void }) {
  const [artifact, setArtifact] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const caption = artifact ? example.artifact : example.expected;
  return <section className="visual-qc" id="compare" aria-labelledby="visual-qc-heading">
    <p className="eyebrow">Step 04 · Compare your output</p>
    <h2 id="visual-qc-heading">{example.title}</h2>
    <div className="qc-switch" role="group" aria-label="Example to display">
      <button type="button" aria-pressed={!artifact} onClick={() => setArtifact(false)}>Expected</button>
      <button type="button" aria-pressed={artifact} onClick={() => setArtifact(true)}>Artifact</button>
    </div>
    <figure>
      <Image src={`/curriculum/qc/${example.image}-${artifact ? "artifact" : "expected"}.webp`} alt={caption} width={950} height={450} sizes="(max-width: 900px) 100vw, 760px" />
      <figcaption>{caption}<small>{example.source}</small></figcaption>
    </figure>
    <fieldset>
      <legend>Verify your own output before continuing</legend>
      {example.criteria.map((item) => <label key={item}>
        <input type="checkbox" checked={checked.includes(item)} onChange={(event) => {
          const next = event.target.checked ? [...checked, item] : checked.filter((value) => value !== item);
          setChecked(next);
          onVerified(next.length === example.criteria.length);
        }} /> {item}
      </label>)}
    </fieldset>
  </section>;
}
