import { courses, getAllLessons, getLesson } from "@/lib/content/catalog";
import { getL3Activities } from "@/lib/content/l3-mri-activities";
import { BOOKMARKS_KEY, getAllNotes, getBookmarks, NOTES_KEY } from "@/lib/notes/store";
import {
  parseRefresher, parseRefresherDraft, readRefresher, refresherDraftKey, refresherKey,
  validateRefresher, validateRefresherDraft, type L3RefresherResult, type RefresherDraft,
} from "@/lib/progress/l3-refresher";
import { lessonVideoId, parseVideoPosition, readVideoPosition, videoPositionKey, type VideoPosition } from "@/lib/progress/video-position";
import type { UserBookmark, UserNote } from "@/lib/types";

interface RefresherProgress {
  result?: L3RefresherResult;
  draft?: RefresherDraft;
}

export interface BackupActivity {
  notes: UserNote[];
  bookmarks: UserBookmark[];
  refreshers: Record<string, RefresherProgress>;
  videos: Record<string, VideoPosition>;
}

const l3Lessons = courses.filter(({ slug }) => slug === "l3-mri-certification-prep").flatMap(getAllLessons);
const l3QuestionIds = new Map(l3Lessons.map((lesson) => [
  lesson.id,
  getL3Activities(lesson).questions.map(({ id }) => id),
]));
const videoIds = new Set([
  ...courses.flatMap(getAllLessons).flatMap((lesson) =>
    lesson.blocks.flatMap((block, index) => block.type === "video" ? [lessonVideoId(lesson.id, index)] : [])),
  ...l3Lessons.map(({ id }) => lessonVideoId(id, "walkthrough")),
]);

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function noteOrBookmark(value: unknown) {
  if (!record(value)) return;
  const { id, createdAt, courseSlug, lessonSlug, lessonId } = value;
  if (typeof id !== "string" || !id || !validDate(createdAt) ||
      typeof courseSlug !== "string" || typeof lessonSlug !== "string") return;
  const target = getLesson(courseSlug, lessonSlug);
  if (!target || lessonId !== target.lesson.id) return;
  return { id, createdAt, courseSlug, lessonSlug, lessonId, lessonTitle: target.lesson.title, courseTitle: target.course.title };
}

function parseNote(value: unknown): UserNote | undefined {
  if (!record(value)) return;
  const target = noteOrBookmark(value);
  const { content, updatedAt, timestampSeconds, anchorBlockId } = value;
  if (!target || typeof content !== "string" || !validDate(updatedAt) ||
      (timestampSeconds !== undefined && (typeof timestampSeconds !== "number" || !Number.isFinite(timestampSeconds) || timestampSeconds < 0)) ||
      (anchorBlockId !== undefined && typeof anchorBlockId !== "string")) return;
  return { ...target, content, updatedAt, timestampSeconds, anchorBlockId };
}

export function parseBackupActivity(value: unknown): { activity: BackupActivity; skipped: number } {
  if (!record(value) || !Array.isArray(value.notes) || !Array.isArray(value.bookmarks) ||
      !record(value.refreshers) || !record(value.videos)) {
    throw new Error("Invalid study activity in backup");
  }
  const notes = value.notes.flatMap((item) => parseNote(item) ?? []);
  const bookmarks = value.bookmarks.flatMap((item) => noteOrBookmark(item) ?? []);
  let skipped = value.notes.length - notes.length + value.bookmarks.length - bookmarks.length;
  const refreshers = Object.fromEntries(Object.entries(value.refreshers).flatMap(([id, item]) => {
    const ids = l3QuestionIds.get(id);
    if (!ids || !record(item)) { skipped++; return []; }
    const result = validateRefresher(item.result);
    const draft = validateRefresherDraft(item.draft, ids);
    if (item.result !== undefined && !result) skipped++;
    if (item.draft !== undefined && !draft) skipped++;
    return result || draft ? [[id, { result: result ?? undefined, draft: draft ?? undefined }]] : [];
  }));
  const videos = Object.fromEntries(Object.entries(value.videos).flatMap(([id, item]) => {
    const position = videoIds.has(id) ? parseVideoPosition(item) : undefined;
    if (!position) { skipped++; return []; }
    return [[id, position]];
  }));
  return { activity: { notes, bookmarks, refreshers, videos }, skipped };
}

export function readBackupActivity(): BackupActivity {
  const refreshers = Object.fromEntries([...l3QuestionIds].flatMap(([id, ids]) => {
    const result = parseRefresher(readRefresher(refresherKey(id)));
    const draft = parseRefresherDraft(readRefresher(refresherDraftKey(id)), ids);
    return result || draft ? [[id, { result: result ?? undefined, draft: draft ?? undefined }]] : [];
  }));
  const videos = Object.fromEntries([...videoIds].flatMap((id) => {
    const position = readVideoPosition(id);
    return position ? [[id, position]] : [];
  }));
  return { notes: getAllNotes(), bookmarks: getBookmarks(), refreshers, videos };
}

function mergeBy<T>(
  local: T[], incoming: T[], key: (value: T) => string, date: (value: T) => string,
): T[] {
  const values = new Map(local.map((value) => [key(value), value]));
  for (const value of incoming) {
    const current = values.get(key(value));
    if (!current || Date.parse(date(value)) > Date.parse(date(current))) values.set(key(value), value);
  }
  return [...values.values()].sort((a, b) => Date.parse(date(b)) - Date.parse(date(a)));
}

export function planActivityImport(incoming: BackupActivity): Map<string, string | null> {
  const local = readBackupActivity();
  const changes = new Map<string, string | null>();
  if (incoming.notes.length) changes.set(NOTES_KEY, JSON.stringify(
    mergeBy(local.notes, incoming.notes, (note) => note.id, (note) => note.updatedAt),
  ));
  if (incoming.bookmarks.length) changes.set(BOOKMARKS_KEY, JSON.stringify(
    mergeBy(local.bookmarks, incoming.bookmarks, (bookmark) => bookmark.lessonId, (bookmark) => bookmark.createdAt),
  ));
  for (const [id, { result: incomingResult, draft: incomingDraft }] of Object.entries(incoming.refreshers)) {
    const { result: current, draft: currentDraft } = local.refreshers[id] ?? {};
    const preferIncomingResult = incomingResult && (!current || (
      current.updatedAt && incomingResult.updatedAt
        ? Date.parse(incomingResult.updatedAt) > Date.parse(current.updatedAt)
        : incomingResult.attempts > current.attempts));
    const result = preferIncomingResult ? incomingResult : current;
    if (preferIncomingResult) changes.set(refresherKey(id), JSON.stringify(incomingResult));
    const draft = incomingDraft && (!currentDraft || Date.parse(incomingDraft.updatedAt) > Date.parse(currentDraft.updatedAt))
      ? incomingDraft : currentDraft;
    if (draft && (!result?.updatedAt || Date.parse(draft.updatedAt) > Date.parse(result.updatedAt))) {
      changes.set(refresherDraftKey(id), JSON.stringify(draft));
    } else if (currentDraft) {
      changes.set(refresherDraftKey(id), null);
    }
  }
  for (const [id, position] of Object.entries(incoming.videos)) {
    const current = local.videos[id];
    if (!current || Date.parse(position.updatedAt) > Date.parse(current.updatedAt)) {
      changes.set(videoPositionKey(id), JSON.stringify(position));
    }
  }
  return changes;
}
