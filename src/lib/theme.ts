export const themeModes = ["system", "light", "dark"] as const;

export type ThemeMode = (typeof themeModes)[number];
export type ResolvedTheme = "light" | "dark";

export const defaultThemeMode: ThemeMode = "system";
export const themeModeStorageKey = "smpl.themeMode";
export const systemThemeMediaQuery = "(prefers-color-scheme: dark)";

export function normalizeThemeMode(value: unknown): ThemeMode {
  return themeModes.includes(value as ThemeMode)
    ? (value as ThemeMode)
    : defaultThemeMode;
}

export function resolveThemeMode(
  mode: ThemeMode,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (mode === "system") {
    return systemPrefersDark ? "dark" : "light";
  }

  return mode;
}

export function applyResolvedTheme(
  theme: ResolvedTheme,
  root: HTMLElement | null = typeof document === "undefined"
    ? null
    : document.documentElement,
) {
  if (root === null) {
    return;
  }

  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

export function readCachedThemeMode(
  storage: Pick<Storage, "getItem"> | null | undefined = getBrowserStorage(),
): ThemeMode {
  if (!storage) {
    return defaultThemeMode;
  }

  try {
    const storedValue = storage.getItem(themeModeStorageKey);
    return storedValue === "light" || storedValue === "dark" || storedValue === "system"
      ? storedValue
      : defaultThemeMode;
  } catch {
    return defaultThemeMode;
  }
}

export function cacheThemeMode(
  mode: ThemeMode,
  storage: Pick<Storage, "setItem"> | null | undefined = getBrowserStorage(),
) {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(themeModeStorageKey, mode);
  } catch {
    // A disabled localStorage mirror must not block the persisted app setting.
  }
}

export function getSystemPrefersDark() {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
    ? window.matchMedia(systemThemeMediaQuery).matches
    : false;
}

export function watchSystemThemePreference(
  query: Pick<MediaQueryList, "matches" | "addEventListener" | "removeEventListener">,
  onChange: (prefersDark: boolean) => void,
) {
  const handleChange = (event: MediaQueryListEvent) => onChange(event.matches);

  onChange(query.matches);
  query.addEventListener("change", handleChange);

  return () => {
    query.removeEventListener("change", handleChange);
  };
}

function getBrowserStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
