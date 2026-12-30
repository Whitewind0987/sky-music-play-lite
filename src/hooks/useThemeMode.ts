import { useCallback, useEffect, useRef, useState } from "react";
import { applyNativeWindowTheme } from "../lib/nativeWindowTheme";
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
  const nativeThemeSyncRef = useRef<Promise<void>>(Promise.resolve());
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

  useEffect(() => {
    nativeThemeSyncRef.current = nativeThemeSyncRef.current.then(async () => {
      await applyNativeWindowTheme(themeMode);
    });
  }, [themeMode]);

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
