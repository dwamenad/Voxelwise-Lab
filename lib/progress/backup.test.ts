import { describe, expect, it, vi } from "vitest";
import { foundationsCourse, getAllLessons } from "@/lib/content/catalog";
import { mergeProgress, parseProgressBackup, serializeProgressBackup } from "@/lib/progress/backup";
import { BOOKMARKS_KEY, getAllNotes, getBookmarks, NOTES_KEY } from "@/lib/notes/store";
import { getL3Activities } from "@/lib/content/l3-mri-activities";
import { l3MriCourse } from "@/lib/content/l3-mri";
import { planActivityImport, readBackupActivity, type BackupActivity } from "@/lib/progress/backup-activity";
import { writeStorageBatch } from "@/lib/progress/storage-batch";
import { lessonVideoId } from "@/lib/progress/video-position";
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

describe("portable study activity", () => {
  const date = "2026-11-30T18:00:00.000Z";
  const later = "2026-11-30T19:00:00.000Z";
  const l3 = l3MriCourse.modules[0].lessons[0];
  const questionIds = getL3Activities(l3).questions.map(({ id }) => id);
  const videoId = lessonVideoId(firstLesson.id, 0);
  const location = {
    lessonId: firstLesson.id, courseSlug: foundationsCourse.slug, lessonSlug: firstLesson.slug,
    lessonTitle: firstLesson.title, courseTitle: foundationsCourse.title, createdAt: date,
  };
  const activity: BackupActivity = {
    notes: [{ ...location, id: "shared-note", content: "Incoming revision", updatedAt: date }],
    bookmarks: [{ ...location, id: "incoming-bookmark" }],
    refreshers: {
      [l3.id]: {
        result: { attempts: 1, fullScore: 19, lastScore: 19, lastTotal: 20, missedIds: [questionIds[0]], updatedAt: date },
        draft: { mode: "full", questionIds, orderSeed: 1, results: [true], updatedAt: later },
      },
    },
    videos: { [videoId]: { seconds: 20, updatedAt: date } },
  };

  it("merges version 2 with local notes and finished refresher results without reviving an older draft", () => {
    localStorage.clear();
    writeStorageBatch(planActivityImport({
      ...activity,
      notes: [{ ...activity.notes[0], content: "Local revision", updatedAt: later }],
      refreshers: {
        [l3.id]: {
          result: { ...activity.refreshers[l3.id].result!, attempts: 2, updatedAt: "2026-11-30T20:00:00.000Z" },
        },
      },
    }));
    const restored = parseProgressBackup(serializeProgressBackup(progress, activity));
    expect(restored.skipped).toBe(0);
    expect(restored.activity?.refreshers[l3.id].draft?.results).toEqual([true]);
    writeStorageBatch(planActivityImport(restored.activity!));
    const merged = readBackupActivity();
    expect(merged.notes.map((note) => note.content)).toEqual(["Local revision"]);
    expect(merged.bookmarks).toHaveLength(1);
    expect(merged.refreshers[l3.id].result?.attempts).toBe(2);
    expect(merged.refreshers[l3.id].draft).toBeUndefined();
    expect(merged.videos[videoId].seconds).toBe(20);
  });

  it("skips invalid activity data and rolls back a failed import", () => {
    localStorage.clear();
    const restored = parseProgressBackup(serializeProgressBackup(progress, {
      ...activity,
      notes: [...activity.notes, { ...activity.notes[0], id: "invalid", lessonSlug: "removed-lesson" }],
      videos: { ...activity.videos, "removed-lesson:0": { seconds: 5, updatedAt: date } },
    }));
    expect(restored.skipped).toBe(2);
    const original = Storage.prototype.setItem;
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key === BOOKMARKS_KEY) throw new DOMException("Storage full", "QuotaExceededError");
      original.call(this, key, value);
    });
    try {
      expect(() => writeStorageBatch(planActivityImport(restored.activity!))).toThrow();
    } finally {
      setItem.mockRestore();
    }
    expect(localStorage.getItem(NOTES_KEY)).toBeNull();
    expect(getAllNotes()).toEqual([]);
    expect(getBookmarks()).toEqual([]);
  });
});
