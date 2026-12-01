import { describe, expect, it } from "vitest";
import { foundationsCourse, getAllLessons } from "@/lib/content/catalog";
import { mergeProgress, parseProgressBackup, serializeProgressBackup } from "@/lib/progress/backup";
import { DEFAULT_PROGRESS, type LocalProgressState } from "@/lib/progress/store";

const [firstLesson, secondLesson] = getAllLessons(foundationsCourse);
const progress: LocalProgressState = {
  enrolledCourseSlugs: [foundationsCourse.slug],
  completedLessonIds: [firstLesson.id],
  lastViewed: {
    courseSlug: foundationsCourse.slug,
    lessonSlug: firstLesson.slug,
    viewedAt: "2026-11-28T12:00:00.000Z",
  },
};

describe("progress backups", () => {
  it("round-trips progress with the versioned format", () => {
    const serialized = serializeProgressBackup(progress);
    expect(JSON.parse(serialized)).toMatchObject({ format: "fsl-academy-progress", version: 1 });
    expect(parseProgressBackup(serialized)).toEqual({ progress, skipped: 0 });
  });

  it("deduplicates known entries and reports unavailable content", () => {
    const staleProgress: LocalProgressState = {
      enrolledCourseSlugs: [foundationsCourse.slug, "removed-course", foundationsCourse.slug],
      completedLessonIds: [firstLesson.id, "removed-lesson", firstLesson.id],
      lastViewed: { ...progress.lastViewed!, lessonSlug: "removed-lesson" },
    };
    expect(parseProgressBackup(serializeProgressBackup(staleProgress))).toEqual({
      progress: {
        enrolledCourseSlugs: [foundationsCourse.slug],
        completedLessonIds: [firstLesson.id],
      },
      skipped: 3,
    });
  });

  it("rejects malformed files, unsupported versions, and invalid timestamps", () => {
    const serialized = serializeProgressBackup(progress);
    for (const contents of [
      "{",
      "[]",
      serialized.replace('"version": 1', '"version": 2'),
      serialized.replace(JSON.stringify(firstLesson.id), "123"),
      serialized.replace("2026-11-28T12:00:00.000Z", "invalid"),
    ]) {
      expect(() => parseProgressBackup(contents)).toThrow();
    }
  });


  it("round-trips step position and timestamps while keeping older backup files valid", () => {
    const detailed: LocalProgressState = {
      ...progress,
      completedAt: { [firstLesson.id]: "2026-11-29T12:00:00.000Z" },
      lastViewed: { ...progress.lastViewed!, step: 4 },
    };
    const restored = parseProgressBackup(serializeProgressBackup(detailed)).progress;
    expect(restored).toEqual(detailed);
    expect(mergeProgress(detailed, progress).completedAt).toEqual(detailed.completedAt);
    expect(() => parseProgressBackup(serializeProgressBackup({
      ...detailed, lastViewed: { ...detailed.lastViewed!, step: 8 },
    }))).toThrow();
  });

  it("preserves progress from both browsers and chooses the newer visit", () => {
    const newer: LocalProgressState = {
      ...DEFAULT_PROGRESS,
      completedLessonIds: [secondLesson.id],
      lastViewed: {
        courseSlug: foundationsCourse.slug,
        lessonSlug: secondLesson.slug,
        viewedAt: "2026-11-29T12:00:00.000Z",
      },
    };
    expect(mergeProgress(progress, newer)).toEqual({
      ...progress,
      completedLessonIds: [firstLesson.id, secondLesson.id],
      lastViewed: newer.lastViewed,
    });
    expect(mergeProgress(newer, progress).lastViewed).toEqual(newer.lastViewed);
    expect(mergeProgress(progress, progress)).toEqual(progress);
    expect(mergeProgress(DEFAULT_PROGRESS, progress)).toEqual(progress);
  });
});
