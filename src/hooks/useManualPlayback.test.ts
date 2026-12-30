import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uiText } from "../i18n/uiText";
import type {
  ManualForegroundPlaybackPreparedStartRequest,
  ManualPlaybackStepResponse,
} from "../lib/tauriApi";

const tauri = vi.hoisted(() => ({
  listenManualPlaybackEvents: vi.fn(async () => () => {}),
  startPreparedManualBackgroundPlayback: vi.fn(),
  startPreparedManualForegroundPlayback: vi.fn(),
  stepManualPlayback: vi.fn(),
  stopManualPlayback: vi.fn(async () => {}),
}));

vi.mock("../lib/tauriApi", () => tauri);

import { useManualPlayback } from "./useManualPlayback";

function createHarness() {
  const song = {
    name: "Test song",
    bpm: 120,
    bitsPerPage: 16,
    pitchLevel: 0,
    isComposed: false,
    songNotes: [
      { time: 0, key: "1Key0" },
      { time: 500, key: "1Key1" },
    ],
  };
  const onPlaybackCompleted = vi.fn();
  let hook: ReturnType<typeof useManualPlayback> | null = null;
  const options: Parameters<typeof useManualPlayback>[0] = {
    appendLog: vi.fn(),
    currentSongId: "local-a",
    experimentalInputEnabled: true,
    foregroundKeyHoldMs: 40,
    getOrPreparePlaybackPlan: vi.fn(async () => ({
      cacheKey: { keyMappingSignature: "test", songIdentity: "local-a" },
      preparedPlanId: 7,
      song,
    })),
    invalidatePlaybackPlan: vi.fn(),
    isSongAvailable: () => true,
    onPlaybackCompleted,
    outputMode: "foreground",
    showNotice: vi.fn(),
    targetWindowCompatibilityProfile: "legacy-activate-scan-lparam",
    targetWindowHwnd: null,
    targetWindowKeyHoldMs: 30,
    text: uiText["en-US"],
  };

  renderToStaticMarkup(
    createElement(function Harness() {
      hook = useManualPlayback(options);
      return null;
    }),
  );

  return {
    hook: hook as unknown as ReturnType<typeof useManualPlayback>,
    onPlaybackCompleted,
  };
}

describe("manual playback completion eligibility", () => {
  let nextSessionId = 1;

  beforeEach(() => {
    nextSessionId = 1;
    tauri.startPreparedManualForegroundPlayback.mockImplementation(
      async (
        request: ManualForegroundPlaybackPreparedStartRequest,
      ): Promise<ManualPlaybackStepResponse> => ({
        didAdvance: true,
        groupCount: 2,
        groupIndex: request.startGroupIndex ?? 0,
        hasNextGroup: true,
        nextSourceTimeMs: 500,
        sessionId: nextSessionId++,
        sourceTimeMs: 0,
        state: "active",
        totalMs: 1000,
      }),
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("counts a manual session started from the beginning and ignores duplicate finish events", async () => {
    const harness = createHarness();
    const response = await harness.hook.handleStep({
      songId: "local-a",
      songIndex: 0,
      songName: "Test song",
    });

    expect(response?.sessionId).toBe(1);
    expect(tauri.startPreparedManualForegroundPlayback).toHaveBeenCalledWith(
      expect.objectContaining({ startGroupIndex: undefined }),
    );
    expect(harness.hook.getCompletionEligibility()).toBe(true);

    const finishedEvent = {
      sessionId: 1,
      state: "finished" as const,
      type: "finished" as const,
    };
    harness.hook.handlePlaybackEvent(finishedEvent);
    harness.hook.handlePlaybackEvent(finishedEvent);

    expect(harness.onPlaybackCompleted).toHaveBeenCalledTimes(1);
    expect(harness.onPlaybackCompleted).toHaveBeenCalledWith("local-a");
    expect(harness.hook.getState()).toBe("finished");
  });

  it("does not count a manual session started from a middle group", async () => {
    const harness = createHarness();
    await harness.hook.handleStep({
      songId: "local-a",
      songIndex: 0,
      songName: "Test song",
      startGroupIndex: 1,
    });

    expect(tauri.startPreparedManualForegroundPlayback).toHaveBeenCalledWith(
      expect.objectContaining({ startGroupIndex: 1 }),
    );
    expect(harness.hook.getCompletionEligibility()).toBe(false);

    harness.hook.handlePlaybackEvent({
      sessionId: 1,
      state: "finished",
      type: "finished",
    });
    expect(harness.onPlaybackCompleted).not.toHaveBeenCalled();
    expect(harness.hook.getState()).toBe("finished");
  });

  it("preserves an explicit qualifying handoff and rejects a non-qualifying handoff", async () => {
    const harness = createHarness();
    await harness.hook.handleStep({
      songId: "local-a",
      songIndex: 0,
      songName: "Test song",
      startGroupIndex: 1,
      completionEligible: false,
    });
    harness.hook.handlePlaybackEvent({
      sessionId: 1,
      state: "finished",
      type: "finished",
    });
    expect(harness.onPlaybackCompleted).not.toHaveBeenCalled();

    await harness.hook.handleStep({
      songId: "local-a",
      songIndex: 0,
      songName: "Test song",
      startGroupIndex: 1,
      completionEligible: true,
    });
    expect(harness.hook.getCompletionEligibility()).toBe(true);
    harness.hook.handlePlaybackEvent({
      sessionId: 2,
      state: "finished",
      type: "finished",
    });
    expect(harness.onPlaybackCompleted).toHaveBeenCalledTimes(1);
    expect(harness.onPlaybackCompleted).toHaveBeenCalledWith("local-a");
  });
});
