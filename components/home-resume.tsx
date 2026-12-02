"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { lessonResumeFragment, lessonSteps } from "@/lib/progress/lesson-steps";
import { useProgress } from "@/components/progress-provider";

type ResumeLesson = { courseTitle: string; lessonTitle: string; lessonId: string; next?: string };

export function HomeResume({ lessons }: { lessons: Record<string, ResumeLesson> }) {
  const { state } = useProgress();
  const { lastViewed } = state;
  if (!lastViewed) return null;

  const viewed = `/courses/${lastViewed.courseSlug}/lessons/${lastViewed.lessonSlug}`;
  const lastLesson = lessons[viewed];
  if (!lastLesson) return null;
  const advanced = state.completedLessonIds.includes(lastLesson.lessonId) && lastLesson.next;
  const path = advanced || viewed;
  const lesson = lessons[path];
  const step = (advanced ? 1 : lastViewed.step) ?? 1;
  const stepInfo = lessonSteps[step - 1] ?? lessonSteps[0];
  const href = path + lessonResumeFragment(step);

  return (
    <section aria-labelledby="home-resume-heading" className="border-b border-[var(--border)] bg-[var(--surface-sunken)]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-9">
        <div className="min-w-0">
          <p className="eyebrow">{lesson.courseTitle}</p>
          <h2 id="home-resume-heading" className="text-lg font-semibold">{lesson.lessonTitle}</h2>
          <p className="text-sm text-[var(--ink-secondary)]">Step {String(step).padStart(2, "0")} · {stepInfo.label}</p>
        </div>
        <Link className="button button--acid" href={href}>
          Resume lesson <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
