import type { Course } from "@/lib/types";

export interface LocalProgressState {
  enrolledCourseSlugs: string[];
  completedLessonIds: string[];
  completedAt?: Record<string, string>;
  lastViewed?: { courseSlug: string; lessonSlug: string; viewedAt: string; step?: number };
}

export const DEFAULT_PROGRESS: LocalProgressState = {
  enrolledCourseSlugs: [],
  completedLessonIds: [],
};

export function calculateCourseProgress(course: Course, completedLessonIds: string[]): number {
  const lessons = course.modules.flatMap((module) => module.lessons);
  if (lessons.length === 0) return 0;
  const completed = lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
  return Math.round((completed / lessons.length) * 100);
}

export function toggleLessonCompletion(state: LocalProgressState, lessonId: string, completed = true): LocalProgressState {
  const ids = new Set(state.completedLessonIds);
  if (ids.has(lessonId) === completed) return state;
  const completedAt = { ...state.completedAt };
  if (completed) {
    ids.add(lessonId);
    completedAt[lessonId] = new Date().toISOString();
  } else {
    ids.delete(lessonId);
    delete completedAt[lessonId];
  }
  return { ...state, completedLessonIds: [...ids], completedAt };
}

export function enrollInCourse(state: LocalProgressState, courseSlug: string): LocalProgressState {
  return state.enrolledCourseSlugs.includes(courseSlug)
    ? state
    : { ...state, enrolledCourseSlugs: [...state.enrolledCourseSlugs, courseSlug] };
}
