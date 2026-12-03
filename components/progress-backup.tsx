"use client";

import { useState, type ChangeEvent } from "react";
import { Download } from "lucide-react";
import { NOTEBOOK_CHANGE_EVENT } from "@/lib/notes/store";
import { l3RefresherEvent } from "@/lib/progress/l3-refresher";
import { planActivityImport, readBackupActivity } from "@/lib/progress/backup-activity";
import { useProgress } from "@/components/progress-provider";
import {
  MAX_PROGRESS_BACKUP_BYTES,
  mergeProgress,
  parseProgressBackup,
  serializeProgressBackup,
  type ProgressImport,
} from "@/lib/progress/backup";

export function ProgressBackup() {
  const { state, saveImportedProgress } = useProgress();
  const [preview, setPreview] = useState<ProgressImport | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  function exportProgress() {
    setError("");
    const file = new Blob([serializeProgressBackup(state, readBackupActivity())], { type: "application/json" });
    if (file.size > MAX_PROGRESS_BACKUP_BYTES) {
      setError("This backup exceeds 8 MB. Export your study notes separately before reducing the size.");
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fsl-academy-progress-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function readBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setPreview(null);
    setStatus("");
    setError("");
    if (file.size > MAX_PROGRESS_BACKUP_BYTES) {
      setError("Choose an FSL Academy progress backup of 8 MB or less.");
      return;
    }

    setReading(true);
    try {
      setPreview(parseProgressBackup(await file.text()));
    } catch {
      setError("Could not read this backup. Choose a JSON file exported by FSL Academy.");
    } finally {
      setReading(false);
    }
  }

  function importProgress() {
    if (!preview) return;
    try {
      const activity = preview.activity ? planActivityImport(preview.activity) : undefined;
      if (!saveImportedProgress((current) => mergeProgress(current, preview.progress), activity)) {
        throw new Error("Browser storage rejected the import");
      }
      if (activity?.size) {
        window.dispatchEvent(new Event(NOTEBOOK_CHANGE_EVENT));
        window.dispatchEvent(new Event(l3RefresherEvent));
      }
    } catch {
      setError("Could not save imported progress. Check that browser storage is available and has free space, then try again.");
      return;
    }
    setPreview(null);
    setError("");
    setStatus("Progress imported and saved in this browser.");
  }

  return (
    <section aria-labelledby="progress-backup-heading" className="space-y-4 border border-[var(--border)] bg-[var(--surface-sunken)] p-5 sm:p-6">
      <div>
        <h2 id="progress-backup-heading" className="text-xl font-semibold">Progress backup</h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Transfer course progress, notes, bookmarks, video positions, and L3 refresher attempts between browsers.
          Keep the backup private if it contains personal notes.
        </p>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <button className="button button--outline" type="button" onClick={exportProgress}>
          <Download size={16} aria-hidden="true" /> Export progress (.json)
        </button>
        <label className="flex min-w-0 flex-col gap-1 text-sm">
          Choose a progress backup (.json)
          <input
            className="max-w-full text-sm file:mr-2"
            type="file"
            accept=".json,application/json"
            onChange={readBackup}
            disabled={reading}
          />
        </label>
      </div>
      <div role="status" className="text-sm">
        {reading && "Reading progress backup…"}
        {status}
        {preview && (
          <p>
            Course enrollments in backup: {preview.progress.enrolledCourseSlugs.length}.{" "}
            Completed lessons in backup: {preview.progress.completedLessonIds.length}.
            {preview.activity && ` Notes: ${preview.activity.notes.length} · Bookmarks: ${preview.activity.bookmarks.length} · Video positions: ${Object.keys(preview.activity.videos).length} · L3 lessons: ${Object.keys(preview.activity.refreshers).length}.`}
            {preview.progress.lastViewed && " It includes a last-viewed lesson. The more recent visit will be kept."}
            {preview.skipped > 0 && ` Unavailable entries to skip: ${preview.skipped}.`}
          </p>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
      {preview && (
        <div className="flex flex-wrap gap-3">
          <button className="button button--acid" type="button" onClick={importProgress}>Merge progress</button>
          <button className="button button--outline" type="button" onClick={() => { setPreview(null); setError(""); }}>Cancel</button>
        </div>
      )}
    </section>
  );
}
