"use client";

import { useState } from "react";
import { formatBidsEvents } from "@/lib/tools/feat-inputs";

const example = "onset\tduration\ttrial_type\n0\t1.5\tleft\n4\t1.5\tright\n8\t1.5\tleft\n";
const limit = 1024 * 1024;

export function EventTimingFormatter() {
  const [tsv, setTsv] = useState("");
  const [output, setOutput] = useState<{ original: Map<string, string>; files: Map<string, string>; offset: number }>();
  const [discardedVolumes, setDiscardedVolumes] = useState("0");
  const [tr, setTr] = useState("");
  const [error, setError] = useState("");

  function update(value: string) {
    setTsv(value);
    setOutput(undefined);
    setError("");
  }

  return <section className="lab-tool" id="timing-formatter">
    <h2>BIDS event timing formatter</h2>
    <p>Convert one run’s <code>events.tsv</code> into one FEAT file per trial type. Files without a trial-type column use one event file.</p>
    <p>BIDS measures onsets from the first stored volume. FEAT measures from the first volume it keeps. Enter only the volumes FEAT will additionally discard.</p>
    <form onSubmit={(event) => {
      event.preventDefault();
      try {
        const volumes = Number(discardedVolumes);
        const interval = Number(tr);
        if (!Number.isSafeInteger(volumes) || volumes < 0 || (volumes > 0 && (!Number.isFinite(interval) || interval <= 0))) {
          throw new Error("Enter a non-negative whole number of discarded volumes and a positive TR for a timing shift.");
        }
        const offset = volumes === 0 ? 0 : volumes * interval;
        const original = formatBidsEvents(tsv);
        setOutput({ original, files: offset ? formatBidsEvents(tsv, offset) : original, offset });
        setError("");
      } catch (error) {
        setOutput(undefined);
        setError((error as Error).message);
      }
    }}>
      <label>Upload an events.tsv file
        <input type="file" accept=".tsv,text/tab-separated-values" onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file) return;
          update("");
          if (file.size > limit) { setError("Choose a TSV file of 1 MB or less."); return; }
          try { update(await file.text()); } catch { setError("Could not read this TSV file."); }
        }} />
      </label>
      <label>Or paste tab-separated events
        <textarea value={tsv} maxLength={limit} onChange={(event) => update(event.target.value)} rows={6} spellCheck={false} />
      </label>
      <div className="lab-tool__fields">
        <label>Extra volumes discarded in FEAT<input type="number" min="0" step="1" value={discardedVolumes} required
          onChange={(event) => { setDiscardedVolumes(event.target.value); setOutput(undefined); setError(""); }} /></label>
        {Number(discardedVolumes) > 0 && <label>TR in seconds<input type="number" min="0.001" step="any" value={tr} required
          onChange={(event) => { setTr(event.target.value); setOutput(undefined); setError(""); }} /></label>}
      </div>
      <div className="flex flex-wrap gap-3"><button className="button button--acid" type="submit">Format timing files</button>
        <button className="button button--outline" type="button" onClick={() => update(example)}>Load example</button></div>
    </form>
    {error && <p role="alert">{error}</p>}
    {output && <div className="lab-tool__output">
      <p role="status">{output.offset ? `Onsets shifted earlier by ${Number(output.offset.toFixed(9))} s. Review any negative onsets for your design.` : "Original onsets preserved."}</p>
      {Array.from(output.files, ([type, data], index) => <div key={type}>
        <a className="text-link" download={`${String(index + 1).padStart(2, "0")}-${type.replace(/[^a-z0-9_-]/gi, "_") || "event"}.txt`}
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(data)}`}>Download {type} timing</a>
        {output.offset > 0 && <details><summary>Original timing</summary><pre>{output.original.get(type)}</pre></details>}
        <pre aria-label={output.offset ? "Adjusted timing" : "Timing file"}>{data}</pre>
      </div>)}
    </div>}
  </section>;
}
