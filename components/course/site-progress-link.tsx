"use client";

import Link from "next/link";
import { useProgress } from "@/components/progress-provider";

export function SiteProgressLink({ lessonIds }: { lessonIds: string[] }) {
  const { state } = useProgress();
  const completed = new Set(state.completedLessonIds);
  const count = lessonIds.filter((id) => completed.has(id)).length;
  const percent = Math.round(count / lessonIds.length * 100);
  return <Link className="site-progress-link" href="/my-progress" aria-label={`My Progress, ${count} of ${lessonIds.length} lessons completed`}>
    <span className="site-progress-ring" style={{ background: `conic-gradient(var(--accent) ${percent}%, var(--border) 0)` }} aria-hidden="true"><span>{percent}%</span></span>
    <span>My Progress<small>{count} lessons</small></span>
  </Link>;
}
