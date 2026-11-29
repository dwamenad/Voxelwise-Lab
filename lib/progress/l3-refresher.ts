import type { L3Question } from "@/lib/content/l3-mri-activities";

export interface L3RefresherResult {
  attempts: number;
  fullScore: number | null;
  missedIds: string[];
  lastScore: number;
  lastTotal: number;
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

export function parseRefresher(value: string | null): L3RefresherResult | null {
  if (!value) return null;
  try {
    const result = JSON.parse(value);
    if (!result || !Number.isInteger(result.attempts) || result.attempts < 1 ||
      !(result.fullScore === null || Number.isInteger(result.fullScore)) ||
      !Number.isInteger(result.lastScore) || !Number.isInteger(result.lastTotal) ||
      !Array.isArray(result.missedIds) || !result.missedIds.every((id: unknown) => typeof id === "string")) return null;
    return result;
  } catch {
    return null;
  }
}

export function writeRefresher(key: string, result: L3RefresherResult) {
  try {
    window.localStorage.setItem(key, JSON.stringify(result));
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
