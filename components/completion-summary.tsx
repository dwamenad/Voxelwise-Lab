"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { courses } from "@/lib/content/catalog";
import { useProgress } from "@/components/progress-provider";

export function CompletionSummary() {
  const { state } = useProgress();
  const [visible, setVisible] = useState(false);
  const completed = new Set(state.completedLessonIds);
  const summary = courses.flatMap((course) => {
    const modules = course.modules.flatMap((module) => {
      const lessons = module.lessons.filter((lesson) => completed.has(lesson.id));
      return lessons.length ? [{ ...module, lessons, total: module.lessons.length }] : [];
    });
    return modules.length ? [{ ...course, modules }] : [];
  });

  return <section className="completion-summary space-y-4 border border-[var(--border)] bg-[var(--surface-sunken)] p-5 sm:p-6" aria-labelledby="completion-summary-heading">
    <h2 id="completion-summary-heading" className="text-xl font-semibold">Completion summary</h2>
    <p>Self-reported FSL Academy progress from this browser.</p>
    <div className="completion-summary__actions flex flex-wrap gap-3">
      <button className="button button--outline" type="button" aria-expanded={visible} aria-controls="completion-summary-data" onClick={() => setVisible(!visible)}>
        {visible ? "Hide summary" : "Generate completion summary"}
      </button>
      {visible && <button className="button button--acid" type="button" onClick={() => window.print()}><Printer size={16} />Print or save PDF</button>}
    </div>
    {visible && <div id="completion-summary-data" className="space-y-5">
      {summary.length === 0 && <p>No lessons completed yet.</p>}
      {summary.map((course) => <section key={course.id} className="space-y-3">
        <h3 className="text-lg font-semibold">{course.title}</h3>
        {course.modules.map((module) => <div key={module.id}>
          <h4 className="font-semibold">{module.title} · {module.lessons.length} of {module.total} lessons</h4>
          <ul className="list-disc pl-5">
            {module.lessons.map((lesson) => {
              const date = state.completedAt?.[lesson.id];
              return <li key={lesson.id}>{lesson.title} · {date ? <time dateTime={date}>{new Date(date).toLocaleString()}</time> : "Date unavailable"}</li>;
            })}
          </ul>
        </div>)}
      </section>)}
    </div>}
  </section>;
}
