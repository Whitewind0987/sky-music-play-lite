import { describe, expect, it, vi } from "vitest";
import {
  getPlayCount,
  incrementPlayCount,
  removePlayCounts,
  reportNaturalPlaybackCompletion,
  resolvePlaybackCompletionEligibility,
  sanitizePlayCounts,
} from "./playbackCounts";

describe("playback counts", () => {
  it("defaults missing or malformed counts to zero", () => {
    expect(getPlayCount({}, "local-a")).toBe(0);
    expect(sanitizePlayCounts(undefined)).toEqual({});
    expect(
      sanitizePlayCounts({
        "local-a": 3,
        "local-zero": 0,
        "local-negative": -1,
        "local-fraction": 1.5,
        "local-string": "2",
        "": 4,
        "local-large": Number.MAX_SAFE_INTEGER + 1,
      }),
    ).toEqual({ "local-a": 3 });
  });

  it("tracks songs independently by stable LibrarySongId, not by name", () => {
    const firstSong = incrementPlayCount({}, "local-a");
    const secondSong = incrementPlayCount(firstSong, "local-b");

    expect(getPlayCount(secondSong, "local-a")).toBe(1);
    expect(getPlayCount(secondSong, "local-b")).toBe(1);
    expect(incrementPlayCount(secondSong, "local-a")).toEqual({
      "local-a": 2,
      "local-b": 1,
    });
    expect(getPlayCount(firstSong, "local-b")).toBe(0);
  });

  it("counts a completed session once and keeps finish processing independent of eligibility", () => {
    const completedSessionIds = new Set<number>();
    const onCompleted = vi.fn();
    const report = (
      sessionId: number,
      songId: string | null = "local-a",
      eligible = true,
    ) =>
      reportNaturalPlaybackCompletion({
        completedSessionIds,
        eligible,
        onCompleted,
        sessionId,
        songId,
      });

    expect(report(1)).toBe(true);
    expect(report(1)).toBe(false);
    expect(report(2, "local-a", false)).toBe(true);
    expect(report(2)).toBe(false);
    expect(report(3, null)).toBe(true);
    expect(report(4)).toBe(true);
    expect(onCompleted.mock.calls).toEqual([["local-a"], ["local-a"]]);
  });

  it("qualifies only fresh starts or explicit qualifying handoffs", () => {
    expect(resolvePlaybackCompletionEligibility({})).toBe(true);
    expect(
      resolvePlaybackCompletionEligibility({ initialSeekMs: 1000 }),
    ).toBe(false);
    expect(
      resolvePlaybackCompletionEligibility({ initialGroupIndex: 2 }),
    ).toBe(false);
    expect(
      resolvePlaybackCompletionEligibility({
        completionEligible: true,
        initialGroupIndex: 2,
      }),
    ).toBe(true);
    expect(
      resolvePlaybackCompletionEligibility({
        completionEligible: false,
        initialGroupIndex: 0,
      }),
    ).toBe(false);
  });

  it("removes counts only for deleted song IDs", () => {
    const counts = { "local-a": 2, "local-b": 1, "builtin:c": 4 };

    expect(removePlayCounts(counts, ["local-a"])).toEqual({
      "local-b": 1,
      "builtin:c": 4,
    });
    expect(removePlayCounts(counts, ["missing"])).toBe(counts);
  });
});
