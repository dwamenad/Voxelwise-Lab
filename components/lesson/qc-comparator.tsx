"use client";

import Image from "next/image";
import { useId, useState } from "react";
import type { QCExample } from "@/lib/content/visual-qc";
import { saveNote } from "@/lib/notes/store";

type NoteContext = { lessonId: string; courseSlug: string; lessonSlug: string; lessonTitle: string };

export function QCComparator({ example, note, onVerified }: {
  example: QCExample;
  note: NoteContext;
  onVerified: (verified: boolean) => void;
}) {
  const groupId = useId();
  const [artifact, setArtifact] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const [checked, setChecked] = useState<string[]>([]);
  const [decision, setDecision] = useState("Pass");
  const [evidence, setEvidence] = useState("");
  const [noteId, setNoteId] = useState<string>();
  const [saveStatus, setSaveStatus] = useState("");
  const [saveError, setSaveError] = useState("");
  const caption = artifact ? example.artifact : example.expected;
  const prefix = example.assetPrefix ?? `/curriculum/qc/${example.image}`;
  const src = `${prefix}-${artifact ? "artifact" : "expected"}.webp`;

  function saveObservation() {
    if (!evidence.trim()) {
      setSaveError("Describe the output file, view, and evidence before saving.");
      return;
    }
    setSaveError("");
    setSaveStatus("");
    try {
      const saved = saveNote({ ...note, id: noteId, anchorBlockId: "compare",
        content: `QC decision · ${decision}\n\n${evidence.trim()}` });
      setNoteId(saved.id);
      setSaveStatus("Saved in your lesson notes.");
    } catch {
      setSaveError("Could not save to your notebook. Copy the observation before leaving, or try again.");
    }
  }

  return <section className="visual-qc" id="compare" aria-labelledby="visual-qc-heading">
    <p className="eyebrow">Step 04 · Compare your output</p>
    <h2 id="visual-qc-heading">{example.title}</h2>
    <div className="qc-switch" role="group" aria-label="Example to display">
      <button type="button" aria-pressed={!artifact} onClick={() => setArtifact(false)}>Expected</button>
      <button type="button" aria-pressed={artifact} onClick={() => setArtifact(true)}>Artifact</button>
    </div>
    <figure>
      <Image src={src} alt={artifact ? "Artifact example" : "Expected output example"} width={960} height={450} sizes="(max-width: 900px) 100vw, 760px" />
      <figcaption>
        {(!artifact || !example.question) && <span>{caption}</span>}
        <small>{example.source}</small>
        <a className="text-link" href={src} target="_blank" rel="noreferrer">Open image at full size</a>
      </figcaption>
    </figure>
    {artifact && example.question && <fieldset>
      <legend>{example.question.prompt}</legend>
      {example.question.options.map((option, index) => <label key={option}>
        <input type="radio" name={groupId} checked={answer === index} onChange={() => setAnswer(index)} />
        {option}
      </label>)}
      {answer !== undefined && <p role="status">
        {answer === example.question.correct ? "Correct. " : "Look again. "}{example.artifact}
      </p>}
    </fieldset>}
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
    <form className="qc-observation" onSubmit={(event) => { event.preventDefault(); saveObservation(); }}>
      <label>QC decision<select value={decision} onChange={(event) => { setDecision(event.target.value); setSaveStatus(""); }}>
        <option>Pass</option><option>Concern</option><option>Fail</option>
      </select></label>
      <label>File, view, and evidence<textarea value={evidence} onChange={(event) => { setEvidence(event.target.value); setSaveStatus(""); }}
        placeholder="Name the output file, plane or measure, and what you observed." rows={3} required /></label>
      <button className="button button--outline" type="submit">Save QC note</button>
      {saveStatus && <p role="status">{saveStatus}</p>}
      {saveError && <p role="alert">{saveError}</p>}
    </form>
  </section>;
}
