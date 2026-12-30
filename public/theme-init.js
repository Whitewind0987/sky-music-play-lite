(() => {
  const storageKey = "smpl.themeMode";
  let mode = "system";

  try {
    const storedMode = window.localStorage.getItem(storageKey);
    if (storedMode === "light" || storedMode === "dark" || storedMode === "system") {
      mode = storedMode;
    }
  } catch {
    // Fall back to the system appearance when storage is unavailable.
  }

  const systemPrefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = mode === "system" ? (systemPrefersDark ? "dark" : "light") : mode;

  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
