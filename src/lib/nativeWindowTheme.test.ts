import { describe, expect, it, vi } from "vitest";
import {
  applyNativeWindowTheme,
  resolveNativeWindowTheme,
} from "./nativeWindowTheme";

describe("native window theme", () => {
  it("passes null for system mode so Windows can follow the OS theme", () => {
    expect(resolveNativeWindowTheme("system")).toBeNull();
    expect(resolveNativeWindowTheme("light")).toBe("light");
    expect(resolveNativeWindowTheme("dark")).toBe("dark");
  });

  it("applies explicit themes and the system-follow mode through the window API", async () => {
    const setTheme = vi.fn(async () => {});

    await expect(applyNativeWindowTheme("light", setTheme)).resolves.toBe(true);
    await expect(applyNativeWindowTheme("dark", setTheme)).resolves.toBe(true);
    await expect(applyNativeWindowTheme("system", setTheme)).resolves.toBe(true);

    expect(setTheme.mock.calls).toEqual([["light"], ["dark"], [null]]);
  });

  it("does not fail when the native window API is unavailable", async () => {
    await expect(
      applyNativeWindowTheme("dark", async () => {
        throw new Error("not running under Tauri");
      }),
    ).resolves.toBe(false);
  });
});
