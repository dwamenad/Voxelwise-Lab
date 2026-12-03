"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Check, Clipboard, TerminalSquare } from "lucide-react";
import { commandFlags } from "@/lib/content/fsl-flags";
import { commandInDirectory } from "@/lib/tools/shell-arguments";

interface FSLCommandBlockProps {
  command: string;
  directory: string;
  id?: string;
  filename?: string;
  explanation?: string;
  sampleOutput?: string;
  breakdown?: { token: string; meaning: string }[];
}

export function FSLCommandBlock({ command, directory, id, filename, explanation, breakdown, sampleOutput }: FSLCommandBlockProps) {
  const [feedback, setFeedback] = useState("");
  const [selected, setSelected] = useState<string>();
  const timer = useRef<number | undefined>(undefined);
  const flags = commandFlags(command, breakdown);
  const value = commandInDirectory(command, directory);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Copied command");
    } catch {
      setFeedback("Could not copy. Select the command to copy it manually.");
    }
    timer.current = window.setTimeout(() => setFeedback(""), 2200);
  }

  return <section className="command-block fsl-command" id={id}>
    <div className="command-block__header">
      <span><TerminalSquare size={17} />{filename ?? "Terminal"}</span>
      <button className="copy-button" type="button" onClick={copy}>
        {feedback === "Copied command" ? <Check size={15} /> : <Clipboard size={15} />}Copy command
      </button>
    </div>
    <pre><code>{value.split(/(\s+)/).map((word, index) => {
      const flag = word.split("=", 1)[0];
      if (!flags.has(flag)) return word;
      return <Fragment key={index}><button className="command-flag" type="button" aria-pressed={selected === flag}
        aria-label={`Inspect ${flag}`} onClick={() => setSelected(flag)} onMouseEnter={() => setSelected(flag)}>{flag}</button>{word.slice(flag.length)}</Fragment>;
    })}</code></pre>
    {selected && <p className="flag-definition" role="status"><strong>{selected}</strong> {flags.get(selected)}</p>}
    {explanation && <p>{explanation}</p>}
    {sampleOutput && <details className="command-sample">
      <summary>Try with sample output</summary>
      <p>Simulated excerpt for the bundled template. Use the FSL terminal in Neurodesk to run the command.</p>
      <pre aria-label="Simulated command output"><code>{sampleOutput}</code></pre>
      <a href="#compare">Compare with the expected result</a>
    </details>}
    {breakdown?.length ? <details className="command-breakdown">
      <summary>Command breakdown</summary>
      <dl>{breakdown.map(({ token, meaning }) => <div key={token}><dt>{token}</dt><dd>{meaning}</dd></div>)}</dl>
    </details> : null}
    <span className={feedback ? "command-toast" : "sr-only"} role="status">{feedback}</span>
  </section>;
}
