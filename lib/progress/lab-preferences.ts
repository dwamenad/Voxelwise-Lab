const storageEvent = "voxelwise-lab-preference";
const fallback = new Map<string, string>();

export function getLabPreference(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback.get(key) ?? "";
  } catch {
    return fallback.get(key) ?? "";
  }
}

export function setLabPreference(key: string, value: string) {
  fallback.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Keep the preference for this browser tab when storage is blocked.
  }
  window.dispatchEvent(new Event(storageEvent));
}

export function subscribeLabPreferences(listener: () => void) {
  window.addEventListener(storageEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(storageEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export const getServerLabPreference = () => "";
