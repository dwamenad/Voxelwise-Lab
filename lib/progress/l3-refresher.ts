import { writeStorageBatch } from "@/lib/progress/storage-batch";
import type { L3Question } from "@/lib/content/l3-mri-activities";

export interface L3RefresherResult {
  attempts: number;
  fullScore: number | null;
  missedIds: string[];
  lastScore: number;
  lastTotal: number;
  updatedAt?: string;
}

export const l3RefresherEvent = "voxelwise-l3-refresher-updated";

export function refresherKey(lessonId: string) {
  return `voxelwise:l3-refresher:v1:${lessonId}`;
}

export function readRefresher(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export interface RefresherDraft {
  mode: "full" | "missed";
  questionIds: string[];
  results: boolean[];
  orderSeed: number;
  updatedAt: string;
}

export const refresherDraftKey = (lessonId: string) => `${refresherKey(lessonId)}:draft`;

function validDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function integerBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function validateRefresher(value: unknown): L3RefresherResult | null {
  if (!value || typeof value !== "object") return null;
  const { attempts, fullScore, lastScore, lastTotal, missedIds, updatedAt } = value as Partial<L3RefresherResult>;
  if (!integerBetween(attempts, 1, Number.MAX_SAFE_INTEGER) ||
      !(fullScore === null || integerBetween(fullScore, 0, 20)) ||
      !integerBetween(lastTotal, 1, 20) || !integerBetween(lastScore, 0, lastTotal) ||
      !Array.isArray(missedIds) || missedIds.length > 20 || !missedIds.every((id) => typeof id === "string") ||
      (updatedAt !== undefined && !validDate(updatedAt))) return null;
  return { attempts, fullScore, missedIds, lastScore, lastTotal, updatedAt };
}

export function validateRefresherDraft(value: unknown, questionIds: string[]): RefresherDraft | null {
  if (!value || typeof value !== "object") return null;
  const { mode, questionIds: ids, results, orderSeed, updatedAt } = value as Partial<RefresherDraft>;
  if ((mode !== "full" && mode !== "missed") || !Array.isArray(ids) || ids.length === 0 ||
      new Set(ids).size !== ids.length || !ids.every((id) => questionIds.includes(id)) ||
      (mode === "full" && (ids.length !== questionIds.length || ids.some((id, index) => id !== questionIds[index]))) ||
      !Array.isArray(results) || results.length >= ids.length || !results.every((correct) => typeof correct === "boolean") ||
      !integerBetween(orderSeed, 0, Number.MAX_SAFE_INTEGER) || !validDate(updatedAt)) return null;
  return { mode, questionIds: ids, results, orderSeed, updatedAt };
}

export function parseRefresher(value: string | null): L3RefresherResult | null {
  try {
    return validateRefresher(JSON.parse(value ?? "null"));
  } catch {
    return null;
  }
}

export function parseRefresherDraft(value: string | null, questionIds: string[]): RefresherDraft | null {
  try {
    return validateRefresherDraft(JSON.parse(value ?? "null"), questionIds);
  } catch {
    return null;
  }
}

export function writeRefresherDraft(lessonId: string, draft: RefresherDraft): boolean {
  try {
    window.localStorage.setItem(refresherDraftKey(lessonId), JSON.stringify(draft));
    window.dispatchEvent(new Event(l3RefresherEvent));
    return true;
  } catch {
    return false;
  }
}

export function writeRefresher(lessonId: string, result: L3RefresherResult): boolean {
  try {
    writeStorageBatch(new Map([
      [refresherKey(lessonId), JSON.stringify(result)],
      [refresherDraftKey(lessonId), null],
    ]));
    window.dispatchEvent(new Event(l3RefresherEvent));
    return true;
  } catch {
    return false;
  }
}

export function subscribeRefresher(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(l3RefresherEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(l3RefresherEvent, listener);
  };
}

export function arrangeAnswers(question: L3Question, attempt: number): L3Question {
  const options = Math.floor(attempt / question.options.length) % 2 === 0
    ? question.options
    : [...question.options].reverse();
  const shift = attempt % options.length;
  return { ...question, options: [...options.slice(shift), ...options.slice(0, shift)] };
}
