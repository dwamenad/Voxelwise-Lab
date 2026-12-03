export interface VideoPosition {
  seconds: number;
  updatedAt: string;
  checkpointPassed?: boolean;
}

export const videoPositionKey = (id: string) => `voxelwise:video-position:v1:${id}`;
export const lessonVideoId = (lessonId: string, block: number | "walkthrough") => `${lessonId}:${block}`;

export function parseVideoPosition(value: unknown): VideoPosition | undefined {
  if (!value || typeof value !== "object") return;
  const { seconds, updatedAt, checkpointPassed } = value as Partial<VideoPosition>;
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0 ||
      typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt)) ||
      (checkpointPassed !== undefined && typeof checkpointPassed !== "boolean")) return;
  return { seconds, updatedAt, checkpointPassed };
}

export function readVideoPosition(id: string): VideoPosition | undefined {
  try {
    return parseVideoPosition(JSON.parse(window.localStorage.getItem(videoPositionKey(id)) ?? "null"));
  } catch {
    return undefined;
  }
}

export function saveVideoPosition(id: string | undefined, seconds: number, checkpointPassed?: boolean): void {
  if (!id || !Number.isFinite(seconds) || seconds < 0) return;
  const rounded = Math.floor(seconds);
  const previous = readVideoPosition(id);
  if ((previous?.seconds ?? 0) === rounded && previous?.checkpointPassed === checkpointPassed) return;
  try {
    const value = { seconds: rounded, updatedAt: new Date().toISOString(), checkpointPassed };
    window.localStorage.setItem(videoPositionKey(id), JSON.stringify(value));
  } catch {
    // Playback should continue if browser storage is unavailable.
  }
}
