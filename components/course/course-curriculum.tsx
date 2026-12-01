"use client";

import Link from "next/link";
import { CheckCircle2, Circle, Clock3, FileText, PlayCircle } from "lucide-react";
import type { Course } from "@/lib/types";
import { useProgress } from "@/components/progress-provider";

export function CourseCurriculum({ course }: { course: Course }) {
  const { state } = useProgress();
  return <div className="curriculum-list">{course.modules.map((module) => (
    <section key={module.id} className="curriculum-module">
      <header><div><span>Module {module.number}</span><h3>{module.title}</h3></div><span>{module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"}</span></header>
      <ol>{module.lessons.map((lesson) => {
        const complete = state.completedLessonIds.includes(lesson.id);
        const hasVideo = !course.neurodeskRequired || lesson.blocks.some((block) => block.type === "video"
          && (block.status === "published" && block.url || block.voiceVariants?.some((voice) => voice.status === "published" && voice.url)));
        return <li key={lesson.id}><Link href={`/courses/${course.slug}/lessons/${lesson.slug}`}>{complete ? <CheckCircle2 className="is-complete" /> : <Circle />}<span><small>{lesson.number}</small><strong>{lesson.title}</strong><em>{lesson.description}</em><span className="curriculum-media-label">{hasVideo ? "Video available" : "Written lesson"}</span></span><span><Clock3 />{lesson.durationMinutes} min</span>{hasVideo ? <PlayCircle aria-hidden="true" /> : <FileText aria-hidden="true" />}</Link></li>;
      })}</ol>
    </section>
  ))}</div>;
}

