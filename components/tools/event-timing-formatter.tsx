"use client";

import { useState } from "react";
import { formatBidsEvents } from "@/lib/tools/feat-inputs";

const example = "onset\tduration\ttrial_type\n0\t1.5\tleft\n4\t1.5\tright\n8\t1.5\tleft\n";
const limit = 1024 * 1024;

export function EventTimingFormatter() {
  const [tsv, setTsv] = useState("");
  const [output, setOutput] = useState<Map<string, string>>();
  const [error, setError] = useState("");

  function update(value: string) {
    setTsv(value);
    setOutput(undefined);
    setError("");
  }

  return <section className="lab-tool" id="timing-formatter">
    <h2>BIDS event timing formatter</h2>
    <p>Convert one run’s <code>events.tsv</code> into one FEAT timing file per trial type.</p>
    <form onSubmit={(event) => {
      event.preventDefault();
      try {
        setOutput(formatBidsEvents(tsv));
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
      <div className="flex flex-wrap gap-3"><button className="button button--acid" type="submit">Format timing files</button>
        <button className="button button--outline" type="button" onClick={() => update(example)}>Load example</button></div>
    </form>
    {error && <p role="alert">{error}</p>}
    {output && <div className="lab-tool__output">
      {Array.from(output, ([type, data], index) => <div key={type}>
        <a className="text-link" download={`${String(index + 1).padStart(2, "0")}-${type.replace(/[^a-z0-9_-]/gi, "_") || "event"}.txt`}
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(data)}`}>Download {type} timing</a>
        <pre>{data}</pre>
      </div>)}
    </div>}
  </section>;
}
