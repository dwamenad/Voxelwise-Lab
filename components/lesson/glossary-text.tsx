import Link from "next/link";
import type { ReactNode } from "react";
import { glossaryTerms } from "@/lib/content/glossary";

const enabled = new Set(["flame-1-2", "mcflirt", "bbr", "z-statistic", "hrf", "hrf-convolution"]);
const terms = new Map(glossaryTerms.filter((term) => enabled.has(term.slug)).map((term) => [term.term.toLowerCase(), term]));
terms.set("z-stat", terms.get("z-statistic")!);

const names = [...terms.keys()].sort((a, b) => b.length - a.length).map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const pattern = new RegExp(`(?<![\\w-])(?:${names.join("|")})(?![\\w-])`, "gi");

export function glossaryText(value: string, seen: Set<string>): ReactNode[] {
  let start = 0;
  const fragments: ReactNode[] = [];
  for (const match of value.matchAll(pattern)) {
    const term = terms.get(match[0].toLowerCase())!;
    if (seen.has(term.slug)) continue;
    seen.add(term.slug);
    fragments.push(value.slice(start, match.index));
    fragments.push(<span className="glossary-inline" key={match.index}>
      <button type="button" popoverTarget={`glossary-${term.slug}`}>{match[0]}</button>
      <span className="glossary-popover" id={`glossary-${term.slug}`} popover="auto">
        <strong>{term.term}</strong><span>{term.definition}</span>
        <Link href={`/glossary?q=${encodeURIComponent(term.term)}`}>See in glossary</Link>
      </span>
    </span>);
    start = match.index + match[0].length;
  }
  fragments.push(value.slice(start));
  return fragments;
}
