import { commandReferenceAnchor, fslCommandReference, fslFlags } from "@/lib/content/fsl-flags";

export function FSLCommandReference() {
  return <section className="lab-tool" id="fsl-commands">
    <h2>FSL command reference</h2>
    <p>Look up command examples and common flags.</p>
    {fslCommandReference.map(({ name, summary, example }) => <section className="fsl-reference" key={name} id={commandReferenceAnchor(name)}>
      <h3>{name}</h3>
      <p>{summary}</p>
      <pre><code>{example}</code></pre>
      <dl>{Object.entries(fslFlags[name] ?? {}).map(([flag, definition]) => <div key={flag} id={commandReferenceAnchor(name, flag)}>
        <dt><code>{flag}</code></dt><dd>{definition}</dd>
      </div>)}</dl>
    </section>)}
  </section>;
}
