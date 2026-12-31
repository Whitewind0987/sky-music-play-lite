import { getCurrentWindow } from "@tauri-apps/api/window";
import type { ThemeMode } from "./theme";

export type NativeWindowTheme = "light" | "dark" | null;

export function resolveNativeWindowTheme(mode: ThemeMode): NativeWindowTheme {
  // Passing null asks Tauri/Windows to follow the operating system theme.
  return mode === "system" ? null : mode;
}

export async function applyNativeWindowTheme(
  mode: ThemeMode,
  setTheme: (theme: NativeWindowTheme) => Promise<void> = (theme) =>
    getCurrentWindow().setTheme(theme),
) {
  try {
    await setTheme(resolveNativeWindowTheme(mode));
    return true;
  } catch {
    // Browser-only previews and non-Tauri hosts do not expose the window API.
    return false;
  }
}
