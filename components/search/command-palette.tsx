"use client";

import Link from "next/link";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { searchContent } from "@/lib/content/search";

export function CommandPalette() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<typeof searchContent>();
  const results = query.trim() && index ? index(query).slice(0, 12) : [];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else dialog.current?.showModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function loadIndex() {
    if (!index) void import("@/lib/content/search").then(({ searchContent }) => setIndex(() => searchContent));
  }

  return <>
    <button className="palette-trigger" type="button" aria-label="Search courses and commands" onClick={() => dialog.current?.showModal()}>
      <Search size={17} aria-hidden="true" /><kbd>⌘/Ctrl K</kbd>
    </button>
    <dialog ref={dialog} className="command-palette" aria-labelledby="palette-title" onClose={() => setQuery("")}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("input, li a"));
        const position = items.indexOf(document.activeElement as HTMLElement);
        const next = items[(position + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
        event.preventDefault();
        next?.focus();
      }}>
      <div className="command-palette__body">
        <h2 id="palette-title" className="sr-only">Search FSL Academy</h2>
        <form action="/search" className="command-palette__form">
          <Search size={19} aria-hidden="true" />
          <input autoFocus aria-label="Search lessons, commands, and glossary" name="q" value={query}
            onFocus={loadIndex} onChange={(event) => setQuery(event.target.value)} placeholder="Search lessons, commands, and terms" />
          <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </form>
        <p role="status" className={query.trim() ? "sr-only" : "command-palette__hint"}>
          {query.trim() ? (index ? `${results.length} results` : "Loading search") : "Try FLIRT, contrasts, or HRF."}
        </p>
        {results.length > 0 && <ul>{results.map((result) => <li key={result.id}>
          <Link href={result.href} onClick={() => dialog.current?.close()}>
            <strong>{result.title}</strong><small>{result.type} · {result.description}</small>
          </Link>
        </li>)}</ul>}
        {query.trim() && index && results.length === 0 && <p className="command-palette__hint">No matching results.</p>}
        {query.trim() && <Link className="command-palette__all" href={`/search?q=${encodeURIComponent(query)}`} onClick={() => dialog.current?.close()}>See all results</Link>}
      </div>
    </dialog>
  </>;
}
