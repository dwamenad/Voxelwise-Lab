import { courses, getAllLessons, getLesson } from "@/lib/content/catalog";
import type { LocalProgressState } from "@/lib/progress/store";

export const MAX_PROGRESS_BACKUP_BYTES = 256 * 1024;

const backupFormat = "fsl-academy-progress";
const courseSlugs = new Set(courses.map((course) => course.slug));
const lessonIds = new Set(courses.flatMap(getAllLessons).map((lesson) => lesson.id));

export interface ProgressImport {
  progress: LocalProgressState;
  skipped: number;
}

type LastViewed = NonNullable<LocalProgressState["lastViewed"]>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isLastViewed(value: unknown): value is LastViewed {
  return isRecord(value)
    && typeof value.courseSlug === "string"
    && typeof value.lessonSlug === "string"
    && typeof value.viewedAt === "string"
    && Number.isFinite(Date.parse(value.viewedAt));
}

export function serializeProgressBackup(progress: LocalProgressState): string {
  const { enrolledCourseSlugs, completedLessonIds, lastViewed } = progress;
  return JSON.stringify({
    format: backupFormat,
    version: 1,
    progress: { enrolledCourseSlugs, completedLessonIds, lastViewed },
  }, null, 2);
}

export function parseProgressBackup(contents: string): ProgressImport {
  const backup: unknown = JSON.parse(contents);

  if (!isRecord(backup) || backup.format !== backupFormat) {
    throw new Error("Invalid progress backup format");
  }
  if (backup.version !== 1) {
    throw new Error("Unsupported progress backup version");
  }

  const { progress } = backup;
  if (!isRecord(progress)
    || !isStringArray(progress.enrolledCourseSlugs)
    || !isStringArray(progress.completedLessonIds)
    || (progress.lastViewed !== undefined && !isLastViewed(progress.lastViewed))) {
    throw new Error("Invalid progress backup data");
  }

  const enrolled = new Set(progress.enrolledCourseSlugs);
  const completed = new Set(progress.completedLessonIds);
  const enrolledCourseSlugs = [...enrolled].filter((slug) => courseSlugs.has(slug));
  const completedLessonIds = [...completed].filter((id) => lessonIds.has(id));
  const lastViewed = progress.lastViewed && getLesson(progress.lastViewed.courseSlug, progress.lastViewed.lessonSlug)
    ? progress.lastViewed
    : undefined;

  return {
    progress: { enrolledCourseSlugs, completedLessonIds, lastViewed },
    skipped: enrolled.size - enrolledCourseSlugs.length
      + completed.size - completedLessonIds.length
      + Number(Boolean(progress.lastViewed && !lastViewed)),
  };
}

export function mergeProgress(current: LocalProgressState, incoming: LocalProgressState): LocalProgressState {
  const localView = current.lastViewed;
  const incomingView = incoming.lastViewed;
  const hasValidLocalView = isLastViewed(localView) && Boolean(getLesson(localView.courseSlug, localView.lessonSlug));
  const useIncomingView = incomingView
    && (!hasValidLocalView || Date.parse(incomingView.viewedAt) > Date.parse(localView.viewedAt));

  return {
    enrolledCourseSlugs: [...new Set([...current.enrolledCourseSlugs, ...incoming.enrolledCourseSlugs])],
    completedLessonIds: [...new Set([...current.completedLessonIds, ...incoming.completedLessonIds])],
    lastViewed: useIncomingView ? incomingView : localView,
  };
}
