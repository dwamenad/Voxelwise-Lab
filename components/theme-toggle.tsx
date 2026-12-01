"use client";

import { useSyncExternalStore } from "react";
import { getServerThemePreference, getThemePreference, setTheme, subscribeTheme, type ThemePreference } from "@/lib/theme";

export function ThemeToggle() {
  const preference = useSyncExternalStore(subscribeTheme, getThemePreference, getServerThemePreference);
  return <select className="theme-select" aria-label="Color theme" value={preference}
    onChange={(event) => setTheme(event.target.value as ThemePreference)}>
    <option value="system">System</option>
    <option value="light">Light</option>
    <option value="dark">Slate Dark</option>
  </select>;
}
