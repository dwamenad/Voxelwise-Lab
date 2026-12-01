"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useProgress } from "@/components/progress-provider";

type ResumeLesson = { courseTitle: string; lessonTitle: string };

export function HomeResume({ lessons }: { lessons: Record<string, ResumeLesson> }) {
  const { state } = useProgress();
  const { lastViewed } = state;
  if (!lastViewed) return null;

  const href = `/courses/${lastViewed.courseSlug}/lessons/${lastViewed.lessonSlug}`;
  const lesson = lessons[href];
  if (!lesson) return null;

  return (
    <section aria-labelledby="home-resume-heading" className="border-b border-[var(--border)] bg-[var(--surface-sunken)]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-9">
        <div className="min-w-0">
          <p className="eyebrow">{lesson.courseTitle}</p>
          <h2 id="home-resume-heading" className="text-lg font-semibold">{lesson.lessonTitle}</h2>
        </div>
        <Link className="button button--acid" href={href}>
          Resume lesson <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
