import { useCallback, useEffect, useState } from "react";
import {
  applyResolvedTheme,
  cacheThemeMode,
  getSystemPrefersDark,
  normalizeThemeMode,
  readCachedThemeMode,
  resolveThemeMode,
  systemThemeMediaQuery,
  watchSystemThemePreference,
  type ThemeMode,
} from "../lib/theme";

export function useThemeMode() {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() =>
    readCachedThemeMode(),
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    getSystemPrefersDark(),
  );
  const resolvedTheme = resolveThemeMode(themeMode, systemPrefersDark);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    return watchSystemThemePreference(
      window.matchMedia(systemThemeMediaQuery),
      setSystemPrefersDark,
    );
  }, []);

  useEffect(() => {
    applyResolvedTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setThemeMode = useCallback((value: unknown) => {
    const nextThemeMode = normalizeThemeMode(value);
    cacheThemeMode(nextThemeMode);
    setThemeModeState(nextThemeMode);
  }, []);

  return {
    applyPersistedThemeMode: setThemeMode,
    resolvedTheme,
    setThemeMode,
    themeMode,
  };
}
