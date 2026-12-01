"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const HighlightedCourses = createContext<readonly string[] | undefined>(undefined);

export function CurriculumCourse({ code, children }: { code: string; children: ReactNode }) {
  const matches = useContext(HighlightedCourses);
  return <li id={`course-${code.replace(" ", "-")}`} data-match={matches?.includes(code) || undefined}>{children}</li>;
}

export function CurriculumFilter({ topics, children }: {
  topics: ReadonlyArray<readonly [string, readonly string[]]>;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<string>();
  const matches = topics.find(([name]) => name === selected)?.[1];
  return <div className="curriculum-tracks">
    <div className="curriculum-filters" role="group" aria-label="Filter courses by topic">
      <button type="button" aria-pressed={!selected} onClick={() => setSelected(undefined)}>All topics</button>
      {topics.map(([topic]) => <button key={topic} type="button" aria-pressed={selected === topic}
        onClick={() => setSelected(selected === topic ? undefined : topic)}>{topic}</button>)}
    </div>
    {matches && <p role="status" className="curriculum-match">{selected} is covered in {matches.join(", ")}.</p>}
    <HighlightedCourses.Provider value={matches}>{children}</HighlightedCourses.Provider>
  </div>;
}
