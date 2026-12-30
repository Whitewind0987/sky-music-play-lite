import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uiText } from "../i18n/uiText";
import { createLocalSongMetadata } from "../lib/libraryCollections";
import {
  defaultNoteIntervalDelayMs,
  defaultPlaybackSpeed,
  type PlaybackMode,
} from "../types/playbackOptions";
import type { LocalLibrarySong } from "../types/library";
import type { PlaybackQueueItem } from "../types/playbackQueue";
import type { Song } from "../types/score";

const tauri = vi.hoisted(() => ({
  listenForegroundPlaybackEvents: vi.fn(async () => () => {}),
  pauseAutomaticPlaybackForManualHandoff: vi.fn(),
  pauseForegroundPlayback: vi.fn(async () => {}),
  resumeForegroundPlayback: vi.fn(async () => {}),
  seekForegroundPlayback: vi.fn(async () => {}),
  startPreparedForegroundPlayback: vi.fn(),
  stopForegroundPlayback: vi.fn(async () => {}),
  updateForegroundPlaybackOptions: vi.fn(async () => {}),
}));

vi.mock("../lib/tauriApi", () => tauri);

import { useForegroundPlayback } from "./useForegroundPlayback";

const song: Song = {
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

function createLibrarySong(): LocalLibrarySong {
  return {
    id: "local-a",
    importedAt: 1,
    metadata: createLocalSongMetadata(song),
    source: "local-import",
  };
}

function createHarness(
  overrides: {
    librarySongCount?: number;
    peekNextQueueItemAfterCurrent?: () => PlaybackQueueItem | null;
    playbackMode?: PlaybackMode;
  } = {},
) {
  const librarySong = createLibrarySong();
  const librarySongs = [librarySong];
  for (let index = 1; index < (overrides.librarySongCount ?? 1); index += 1) {
    const nextSong = {
      ...song,
      name: `Test song ${index + 1}`,
    };
    librarySongs.push({
      id: `local-${index + 1}`,
      importedAt: index + 1,
      metadata: createLocalSongMetadata(nextSong),
      source: "local-import",
    });
  }
  const nextSongForIndex = (index: number) =>
    index === 0
      ? song
      : {
          ...song,
          name: `Test song ${index + 1}`,
        };
  const librarySongsRef = { current: librarySongs };
  const onPlaybackCompleted = vi.fn();
  const advanceQueuePlayback = vi.fn();
  let hook: ReturnType<typeof useForegroundPlayback> | null = null;
  const options: Parameters<typeof useForegroundPlayback>[0] = {
    advanceQueuePlayback,
    appendLog: vi.fn(),
    currentSong: librarySong,
    experimentalInputEnabled: true,
    getOrPreparePlaybackPlan: vi.fn(async ({ songIndex }) => ({
      cacheKey: { keyMappingSignature: "test", songIdentity: librarySong.id },
      preparedPlanId: 7,
      song: nextSongForIndex(songIndex),
    })),
    getPlaybackOrderNextSongIndex: vi.fn(() => null),
    invalidatePlaybackPlan: vi.fn(),
    isShuffleEnabled: false,
    librarySongsRef,
    noteIntervalDelayMs: defaultNoteIntervalDelayMs,
    onBeforeStart: vi.fn(),
    onPlaybackCompleted,
    peekNextQueueItemAfterCurrent: vi.fn(
      overrides.peekNextQueueItemAfterCurrent ?? (() => null),
    ),
    playbackMode: overrides.playbackMode ?? "sequence",
    playbackSpeed: defaultPlaybackSpeed,
    resolveSongForPlayback: vi.fn(async (songIndex: number) =>
      songIndex === 0 ? song : nextSongForIndex(songIndex),
    ),
    resolveSongForWarmPreparation: vi.fn(async () => null),
    selectedSongIndex: 0,
    setSelectedSongIndex: vi.fn(),
    startQueuePlayback: vi.fn(),
    text: uiText["en-US"],
  };

  renderToStaticMarkup(
    createElement(function Harness() {
      hook = useForegroundPlayback(options);
      return null;
    }),
  );

  return {
    advanceQueuePlayback,
    hook: hook as unknown as ReturnType<typeof useForegroundPlayback>,
    onPlaybackCompleted,
  };
}

async function startWithCountdown(
  hook: ReturnType<typeof useForegroundPlayback>,
) {
  const startPromise = hook.handlePlayForegroundSong(0);
  await vi.advanceTimersByTimeAsync(3000);
  await expect(startPromise).resolves.toBe(true);
}

describe("foreground playback completion eligibility", () => {
  let nextSessionId = 1;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    nextSessionId = 1;
    tauri.startPreparedForegroundPlayback.mockImplementation(async () => ({
      sessionId: nextSessionId++,
      totalMs: 1000,
    }));
    tauri.pauseAutomaticPlaybackForManualHandoff.mockReset();
    tauri.seekForegroundPlayback.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("counts a fresh start after pause/resume and rejects duplicate finish events", async () => {
    const harness = createHarness({ playbackMode: "repeat-one" });
    await startWithCountdown(harness.hook);

    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledWith(
      expect.objectContaining({
        initialGroupIndex: undefined,
        initialProgressMs: undefined,
      }),
    );
    expect(harness.hook.getCompletionEligibility()).toBe(true);

    harness.hook.handlePlaybackEvent({
      sessionId: 1,
      state: "paused",
      type: "state",
    });
    harness.hook.handlePlaybackEvent({
      sessionId: 1,
      state: "playing",
      type: "state",
    });
    expect(harness.hook.getCompletionEligibility()).toBe(true);

    harness.hook.handlePlaybackEvent({
      sessionId: 1,
      type: "finished",
    });
    harness.hook.handlePlaybackEvent({
      sessionId: 1,
      type: "finished",
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(harness.onPlaybackCompleted).toHaveBeenCalledTimes(1);
    expect(harness.onPlaybackCompleted).toHaveBeenCalledWith("local-a");
    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledTimes(2);
  });

  it("counts every independently completed repeat-one session", async () => {
    const harness = createHarness({ playbackMode: "repeat-one" });
    await startWithCountdown(harness.hook);

    harness.hook.handlePlaybackEvent({ sessionId: 1, type: "finished" });
    await vi.advanceTimersByTimeAsync(0);
    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledTimes(2);
    expect(harness.hook.getCompletionEligibility()).toBe(true);

    harness.hook.handlePlaybackEvent({ sessionId: 2, type: "finished" });
    await vi.advanceTimersByTimeAsync(0);

    expect(harness.onPlaybackCompleted.mock.calls).toEqual([
      ["local-a"],
      ["local-a"],
    ]);
    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledTimes(3);
  });

  it("does not count after an in-session seek but still processes repeat-one", async () => {
    const harness = createHarness({ playbackMode: "repeat-one" });
    await startWithCountdown(harness.hook);

    harness.hook.handleSeekForegroundPlayback(500);
    await Promise.resolve();
    expect(harness.hook.getCompletionEligibility()).toBe(false);
    expect(tauri.seekForegroundPlayback).toHaveBeenCalledWith(1, 500);

    harness.hook.handlePlaybackEvent({ sessionId: 1, type: "finished" });
    await vi.advanceTimersByTimeAsync(0);

    expect(harness.onPlaybackCompleted).not.toHaveBeenCalled();
    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledTimes(2);
    expect(harness.hook.getCompletionEligibility()).toBe(true);

    harness.hook.handlePlaybackEvent({ sessionId: 2, type: "finished" });
    await vi.advanceTimersByTimeAsync(0);
    expect(harness.onPlaybackCompleted).toHaveBeenCalledTimes(1);
  });

  it("does not count a session started from a middle group cursor", async () => {
    const harness = createHarness();
    await expect(
      harness.hook.handleStartForegroundPlaybackFromGroup(0, 1, false),
    ).resolves.toBe(true);

    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledWith(
      expect.objectContaining({ initialGroupIndex: 1 }),
    );
    expect(harness.hook.getCompletionEligibility()).toBe(false);

    harness.hook.handlePlaybackEvent({ sessionId: 1, type: "finished" });
    await vi.advanceTimersByTimeAsync(0);
    expect(harness.onPlaybackCompleted).not.toHaveBeenCalled();
  });

  it("still advances the queue after an ineligible natural finish", async () => {
    const queuedItem: PlaybackQueueItem = {
      addedAt: 1,
      id: "queue-1",
      songIndex: 1,
    };
    const harness = createHarness({
      librarySongCount: 2,
      peekNextQueueItemAfterCurrent: () => queuedItem,
      playbackMode: "sequence",
    });
    await startWithCountdown(harness.hook);
    harness.hook.handleSeekForegroundPlayback(500);
    await Promise.resolve();

    harness.hook.handlePlaybackEvent({ sessionId: 1, type: "finished" });
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();

    expect(harness.onPlaybackCompleted).not.toHaveBeenCalled();
    expect(tauri.startPreparedForegroundPlayback).toHaveBeenCalledTimes(2);
    expect(harness.advanceQueuePlayback).toHaveBeenCalledWith(
      "queue-1",
      "local-a",
    );
  });

});
