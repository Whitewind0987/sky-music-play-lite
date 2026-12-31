import { describe, expect, it, vi } from "vitest";
import {
  applyResolvedTheme,
  cacheThemeMode,
  defaultThemeMode,
  normalizeThemeMode,
  readCachedThemeMode,
  resolveThemeMode,
  themeModeStorageKey,
  watchSystemThemePreference,
} from "./theme";

describe("theme mode", () => {
  it("defaults invalid or missing values to following the system", () => {
    expect(normalizeThemeMode(undefined)).toBe(defaultThemeMode);
    expect(normalizeThemeMode("sepia")).toBe("system");
    expect(normalizeThemeMode("light")).toBe("light");
    expect(normalizeThemeMode("dark")).toBe("dark");
  });

  it("resolves explicit modes independently from the system preference", () => {
    expect(resolveThemeMode("system", false)).toBe("light");
    expect(resolveThemeMode("system", true)).toBe("dark");
    expect(resolveThemeMode("light", true)).toBe("light");
    expect(resolveThemeMode("dark", false)).toBe("dark");
  });

  it("caches and restores the selected mode for startup without a flash", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };

    expect(readCachedThemeMode(storage)).toBe("system");
    cacheThemeMode("dark", storage);
    expect(values.get(themeModeStorageKey)).toBe("dark");
    expect(readCachedThemeMode(storage)).toBe("dark");
  });

  it("restores a manual theme after restart while system changes stay independent", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    cacheThemeMode("dark", storage);
    const restoredMode = readCachedThemeMode(storage);

    expect(restoredMode).toBe("dark");
    expect(resolveThemeMode(restoredMode, false)).toBe("dark");
    expect(resolveThemeMode(restoredMode, true)).toBe("dark");
    expect(resolveThemeMode("system", false)).toBe("light");
    expect(resolveThemeMode("system", true)).toBe("dark");
    expect(resolveThemeMode("light", true)).toBe("light");
  });

  it("applies the resolved theme to the root element", () => {
    const root = {
      dataset: {} as Record<string, string>,
      style: {} as Record<string, string>,
    } as unknown as HTMLElement;

    applyResolvedTheme("dark", root);
    expect(root.dataset.theme).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");
  });

  it("reacts to live system appearance changes until unsubscribed", () => {
    const listeners: Array<(event: MediaQueryListEvent) => void> = [];
    const removeEventListener = vi.fn();
    const query = {
      matches: false,
      addEventListener: (
        _type: "change",
        nextListener: (event: MediaQueryListEvent) => void,
      ) => {
        listeners.push(nextListener);
      },
      removeEventListener,
    } as unknown as MediaQueryList;
    const values: boolean[] = [];
    const stop = watchSystemThemePreference(query, (prefersDark) => {
      values.push(prefersDark);
    });

    listeners[0]?.({ matches: true } as MediaQueryListEvent);
    stop();

    expect(values).toEqual([false, true]);
    expect(removeEventListener).toHaveBeenCalledOnce();
  });
});
