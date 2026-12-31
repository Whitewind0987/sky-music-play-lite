// @ts-expect-error Node built-ins are available in the Vitest runtime.
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("theme CSS coverage", () => {
  it("uses shared theme variables for dialogs and score visualizations", async () => {
    const css = (await readFile(
      new URL("../App.css", import.meta.url),
      "utf8",
    )) as string;
    const withoutThemeTokenBlocks = css.replace(
      /:root(?:\[[^\]]+\])?\s*\{[\s\S]*?\n\}/g,
      "",
    );
    const withoutColorFallbacks = withoutThemeTokenBlocks.replace(
      /var\(--[\w-]+,\s*(?:#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\s*\)/g,
      "var(--fallback)",
    );

    expect(css).toContain(':root[data-theme="dark"]');
    expect(withoutColorFallbacks).not.toMatch(
      /#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d/,
    );
    expect(css).toMatch(
      /\.confirm-dialog-card \{[\s\S]*?background: var\(--app-surface\)/,
    );
    expect(css).toMatch(
      /\.library-collect-dialog,[\s\S]*?background: var\(--app-surface\)/,
    );
    expect(css).toMatch(
      /\.library-action-menu \{[\s\S]*?background: var\(--app-surface\)/,
    );
    expect(css).toContain("--score-visual-surface: var(--app-surface-subtle)");
    expect(css).toContain("--score-visual-border: var(--app-border)");
    expect(css).toMatch(
      /\.score-visual-timeline \{[\s\S]*?background: var\(--score-visual-surface\)/,
    );
  });
});
