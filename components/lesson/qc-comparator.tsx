"use client";

import Image from "next/image";
import { useId, useState, useSyncExternalStore } from "react";
import type { QCExample } from "@/lib/content/visual-qc";
import { FEAT_QC_NOTE_ANCHOR, getSavedFeatQC, saveNote, subscribeNotebook } from "@/lib/notes/store";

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
  const [decision, setDecision] = useState("");
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const savedContent = useSyncExternalStore(
    subscribeNotebook,
    () => example.evidencePrompts ? getSavedFeatQC(note.lessonId)?.content ?? "" : "",
    () => "",
  );
  const prompts = example.evidencePrompts ?? [
    { label: "File, view, and evidence", example: "Name the output file, plane or measure, and what you observed." },
  ];
  const [noteId, setNoteId] = useState<string>();
  const [saveStatus, setSaveStatus] = useState("");
  const [saveError, setSaveError] = useState("");
  const caption = artifact ? example.artifact : example.expected;
  const prefix = example.assetPrefix ?? `/curriculum/qc/${example.image}`;
  const src = `${prefix}-${artifact ? "artifact" : "expected"}.webp`;

  function saveObservation() {
    if (!decision || prompts.some(({ label }) => !evidence[label]?.trim())) {
      setSaveError("Choose a decision and describe the evidence for each check.");
      return;
    }
    setSaveError("");
    setSaveStatus("");
    try {
      const observations = prompts.map(({ label }) => {
        const value = evidence[label].trim();
        return example.evidencePrompts ? `### ${label}\n\n${value}` : value;
      });
      const saved = saveNote({
        ...note,
        id: example.evidencePrompts ? getSavedFeatQC(note.lessonId)?.id : noteId,
        anchorBlockId: example.evidencePrompts ? FEAT_QC_NOTE_ANCHOR : "compare",
        content: `QC decision · ${decision}\n\n${observations.join("\n\n")}`,
      });
      setNoteId(saved.id);
      setSaveStatus("Saved in your lesson notes.");
    } catch {
      setSaveError("Could not save to your notebook. Copy the observation before leaving, or try again.");
    }
  }

  return <section className="visual-qc" id="compare" tabIndex={-1} aria-labelledby="visual-qc-heading">
    <p className="eyebrow">Step 04 · Compare your output</p>
    <h2 id="visual-qc-heading">{example.title}</h2>
    <div className="qc-switch" role="group" aria-label="Example to display">
      <button type="button" aria-pressed={!artifact} onClick={() => setArtifact(false)}>Expected</button>
      <button type="button" aria-pressed={artifact} onClick={() => setArtifact(true)}>Artifact</button>
    </div>
    <figure>
      <Image src={src} alt={example.imageDescriptions?.[artifact ? "artifact" : "expected"] ?? (artifact ? "Artifact example" : "Expected output example")} width={960} height={example.imageDescriptions ? 300 : 450} sizes="(max-width: 900px) 100vw, 760px" />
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
      {savedContent && <details><summary>View saved QC record</summary><p className="whitespace-pre-wrap">{savedContent.replace(/^### /gm, "")}</p></details>}
      <label>QC decision<select required value={decision} onChange={(event) => { setDecision(event.target.value); setSaveStatus(""); setSaveError(""); }}>
        <option value="">Choose a decision</option><option>Pass</option><option>Concern</option><option>Fail</option>
      </select></label>
      {prompts.map(({ label, example }) => <label key={label}>{label}
        <textarea value={evidence[label] ?? ""} placeholder={example} rows={3} required maxLength={4000}
          onChange={(event) => {
            setEvidence({ ...evidence, [label]: event.target.value });
            setSaveStatus("");
            setSaveError("");
          }} />
      </label>)}
      {example.evidencePrompts && checked.length !== example.criteria.length && <p>Finish the registration checks above before saving a QC record.</p>}
      <div className="flex flex-wrap gap-2">
        <button className="button button--outline" type="submit"
          disabled={Boolean(example.evidencePrompts && checked.length !== example.criteria.length)}>Save QC note</button>
        {savedContent && <a className="button button--outline" download="feat-capstone-qc.md"
          href={`data:text/markdown;charset=utf-8,${encodeURIComponent(`# FEAT capstone QC\n\n${savedContent}\n`)}`}>Export QC note</a>}
      </div>
      {saveStatus && <p role="status">{saveStatus}</p>}
      {saveError && <p role="alert">{saveError}</p>}
    </form>
  </section>;
}
