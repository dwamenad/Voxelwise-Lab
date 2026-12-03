"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_PROGRESS, enrollInCourse, toggleLessonCompletion, type LocalProgressState } from "@/lib/progress/store";

import { writeStorageBatch } from "@/lib/progress/storage-batch";

const STORAGE_KEY = "fsl-academy-local-progress-v2";
const listeners = new Set<() => void>();
let memoryState: LocalProgressState = DEFAULT_PROGRESS;
let storageLoaded = false;
let storageUnavailable = false;

function parseLocalProgress(raw: string): LocalProgressState {
  const data = JSON.parse(raw) as LocalProgressState | null;
  if (!data || !Array.isArray(data.enrolledCourseSlugs) || !Array.isArray(data.completedLessonIds)) {
    throw new Error("Invalid local progress data.");
  }
  return data;
}

function loadStorage(): LocalProgressState {
  if (storageLoaded || typeof window === "undefined") return memoryState;
  storageLoaded = true;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) memoryState = parseLocalProgress(saved);
  } catch {
    storageUnavailable = true;
  }
  return memoryState;
}

function getSnapshot() {
  return loadStorage();
}

function getServerSnapshot() {
  return DEFAULT_PROGRESS;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      memoryState = parseLocalProgress(event.newValue);
      storageUnavailable = false;
      listeners.forEach((item) => item());
    } catch {
      // Ignore malformed progress written by another tab.
    }
  }
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function updateProgress(
  update: (state: LocalProgressState) => LocalProgressState,
  requireStorage = false,
  additionalChanges?: ReadonlyMap<string, string | null>,
) {
  const nextState = update(loadStorage());
  try {
    writeStorageBatch(new Map([...additionalChanges ?? [], [STORAGE_KEY, JSON.stringify(nextState)]]));
    storageUnavailable = false;
  } catch {
    storageUnavailable = true;
  }
  if (!requireStorage || !storageUnavailable) memoryState = nextState;
  listeners.forEach((listener) => listener());
  return !storageUnavailable;
}

interface ProgressContextValue {
  state: LocalProgressState;
  hydrated: boolean;
  enroll: (courseSlug: string) => void;
  markComplete: (lessonId: string, completed?: boolean) => void;
  recordView: (courseSlug: string, lessonSlug: string, step?: number) => void;
  resetProgress: () => boolean;
  storageUnavailable: boolean;
  saveImportedProgress: (merge: (current: LocalProgressState) => LocalProgressState, activity?: ReadonlyMap<string, string | null>) => boolean;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const unavailable = useSyncExternalStore(subscribe, () => storageUnavailable, () => false);
  const enroll = useCallback((courseSlug: string) => updateProgress((current) => enrollInCourse(current, courseSlug)), []);
  const markComplete = useCallback((lessonId: string, completed = true) => updateProgress((current) => toggleLessonCompletion(current, lessonId, completed)), []);
  const recordView = useCallback((courseSlug: string, lessonSlug: string, step?: number) =>
    updateProgress((current) => {
      const previous = current.lastViewed;
      const sameLesson = previous?.courseSlug === courseSlug && previous.lessonSlug === lessonSlug;
      return { ...current, lastViewed: { courseSlug, lessonSlug, viewedAt: new Date().toISOString(), step: step ?? (sameLesson ? previous.step : undefined) } };
    }), []);
  const resetProgress = useCallback(() => updateProgress(() => DEFAULT_PROGRESS, true), []);
  const saveImportedProgress = useCallback(
    (merge: (current: LocalProgressState) => LocalProgressState, activity?: ReadonlyMap<string, string | null>) => updateProgress(merge, true, activity),
    [],
  );
  const value = useMemo(
    () => ({ state, hydrated: true, enroll, markComplete, recordView, resetProgress, storageUnavailable: unavailable, saveImportedProgress }),
    [state, enroll, markComplete, recordView, resetProgress, unavailable, saveImportedProgress],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress must be used inside ProgressProvider");
  return context;
}
