// SPDX-FileCopyrightText: 2026 Whitewind0987
// SPDX-FileCopyrightText: 2026 wjhhuizi (LemonGo)
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, it, vi } from "vitest";
import type { LocalLibrarySong, UserPlaylist } from "../types/library";
import type { Song } from "../types/score";
import { appDataVersion } from "../types/appData";
import { defaultKeyMapping } from "../types/keyMapping";
import {
  defaultNoteIntervalDelayMs,
  defaultPlaybackMode,
  defaultPlaybackSpeed,
  noteIntervalDelayLimits,
  playbackSpeedLimits,
} from "../types/playbackOptions";
import { defaultPlaybackShortcuts } from "../types/playbackShortcuts";
import { buildPersistedAppData, sanitizePersistedAppData } from "./appData";
import { defaultAccentColor } from "./accentColor";
import { defaultUiScale } from "./uiScale";
import { createLocalSongMetadata } from "./libraryCollections";
import { sortLibraryItems } from "./librarySorting";
import { getLibrarySongCategory, moveLocalLibrarySong } from "./libraryGroups";
import { ImportedScoreSongLoader } from "./importedScoreSongLoader";
import {
  createDefaultV1ToV2UpgradePreferences,
  V1_TO_V2_SUSTAIN_STYLE_PRESETS,
} from "./v1ToV2UpgradePreferences";

function createTestSong(name = "Test Song"): Song {
  return {
    name,
    bpm: 120,
    bitsPerPage: 15,
    pitchLevel: 0,
    isComposed: true,
    songNotes: [
      { time: 0, key: "Key0" },
      { time: 500, key: "Key1" },
    ],
  };
}

function createLocalLibrarySong(id = "local-1"): LocalLibrarySong {
  const song = createTestSong();

  return {
    id,
    importedAt: 123,
    metadata: createLocalSongMetadata(song),
    source: "local-import",
  };
}

function createV2LibrarySong(id = "local-1", song = createTestSong()) {
  return {
    id,
    importedAt: 123,
    song,
    source: "local-import",
  };
}

function createPlaylist(
  id = "playlist-a",
  songIds: string[] = [],
): UserPlaylist {
  return {
    createdAt: 1,
    id,
    name: "Playlist A",
    songIds,
    updatedAt: 2,
  };
}

function buildMinimalPersistedAppData(
  overrides: Partial<Parameters<typeof buildPersistedAppData>[0]> = {},
) {
  return buildPersistedAppData({
    isShuffleEnabled: false,
    keyMapping: defaultKeyMapping,
    language: "zh-CN",
    librarySongs: [],
    likedSongs: [],
    noteIntervalDelayMs: defaultNoteIntervalDelayMs,
    playbackMode: defaultPlaybackMode,
    playbackShortcuts: defaultPlaybackShortcuts,
    playbackSpeed: defaultPlaybackSpeed,
    playlists: [],
    selectedLibraryCategory: "local-imports",
    selectedPlaylistId: null,
    selectedSongIndex: null,
    ...overrides,
  });
}

describe("local library group persistence", () => {
  it.each([undefined, "imported", "converted"] as const)("round-trips group %s, selection, likes, playlists, and sorting", libraryGroup => {
    const song = { ...createLocalLibrarySong(), ...(libraryGroup ? { libraryGroup } : {}) };
    const likedSongs = [{ songId: song.id, likedAt: 1 }];
    const playlists = [createPlaylist("p", [song.id])];
    const sorting = {
      "local-imports": { mode: "name-asc" as const, customOrder: [] },
      converted: { mode: "added-desc" as const, customOrder: libraryGroup === "converted" ? [song.id] : [] },
    };
    const saved = buildMinimalPersistedAppData({
      librarySongs: [song], likedSongs, playlists, librarySorting: sorting,
      selectedLibraryCategory: "converted", selectedSongIndex: 0,
    });
    const loaded = sanitizePersistedAppData(JSON.parse(JSON.stringify(saved)))!;
    expect(loaded.appDataVersion).toBe(3);
    expect(loaded.library.librarySongs).toEqual([song]);
    expect(loaded.library.likedSongs).toEqual(likedSongs);
    expect(loaded.library.playlists).toEqual(playlists);
    expect(loaded.library.sorting).toEqual(sorting);
    expect(loaded.library.selectedLibraryCategory).toBe("converted");
    expect(loaded.library.selectedSongIndex).toBe(0);
    expect(getLibrarySongCategory(loaded.library.librarySongs[0]))
      .toBe(libraryGroup === "converted" ? "converted" : "local-imports");
  });

  it.each([null, "v2", "unknown", 2, {}])("defaults malformed group %j to Local Imports without discarding the song", libraryGroup => {
    const saved = buildMinimalPersistedAppData({ librarySongs: [createLocalLibrarySong()] });
    const raw = JSON.parse(JSON.stringify(saved));
    raw.library.librarySongs[0].libraryGroup = libraryGroup;
    const loaded = sanitizePersistedAppData(raw)!;
    expect(loaded.library.librarySongs).toEqual(saved.library.librarySongs);
  });

  it("restores manual moves in both directions without rewriting metadata or score fallbacks", () => {
    const song = { ...createLocalLibrarySong(), metadata: createLocalSongMetadata({ ...createTestSong(), formatVersion: 2 }) };
    let songs = [song];
    for (const group of ["converted", "imported"] as const) {
      const moved = moveLocalLibrarySong(songs, song.id, group);
      const saved = buildMinimalPersistedAppData({ librarySongs: moved });
      expect(sanitizePersistedAppData(JSON.parse(JSON.stringify(saved)))!.library.librarySongs)
        .toEqual([{ ...song, libraryGroup: group }]);
      songs = moved;
    }
  });
});

describe("buildPersistedAppData", () => {
  it("writes the current appDataVersion", () => {
    expect(buildMinimalPersistedAppData().appDataVersion).toBe(appDataVersion);
    expect(appDataVersion).toBe(3);
  });

  it("defaults missing play counts to zero and round-trips counts by song ID", () => {
    const saved = buildMinimalPersistedAppData({
      playCounts: {
        "builtin:alpha:0": 3,
        "local-alpha": 1,
      },
    });

    expect(saved.library.playCounts).toEqual({
      "builtin:alpha:0": 3,
      "local-alpha": 1,
    });
    expect(
      sanitizePersistedAppData(JSON.parse(JSON.stringify(saved)))?.library
        .playCounts,
    ).toEqual(saved.library.playCounts);

    const oldData = JSON.parse(JSON.stringify(saved));
    delete oldData.library.playCounts;
    const restored = sanitizePersistedAppData(oldData);
    expect(restored?.library.playCounts).toEqual({});
  });

  it("keeps play counts out of songs and keyed by ID across a JSON round trip", () => {
    const songs = [
      createLocalLibrarySong("local-a"),
      createLocalLibrarySong("local-b"),
    ];
    const saved = buildMinimalPersistedAppData({
      librarySongs: songs,
      playCounts: { "local-a": 2, "local-b": 5 },
    });
    const restored = sanitizePersistedAppData(JSON.parse(JSON.stringify(saved)));

    expect(restored?.library.playCounts).toEqual({
      "local-a": 2,
      "local-b": 5,
    });
    expect(JSON.stringify(restored?.library.librarySongs)).not.toContain(
      "playCount",
    );
  });

  it("persists a normalized custom accent color", () => {
    expect(
      buildMinimalPersistedAppData({ accentColor: "#12ABEF" }).accentColor,
    ).toBe("#12abef");
  });

  it("defaults always-on-top to false and preserves explicit true", () => {
    expect(buildMinimalPersistedAppData().alwaysOnTop).toBe(false);
    expect(
      buildMinimalPersistedAppData({ alwaysOnTop: true }).alwaysOnTop,
    ).toBe(true);
  });

  it.each([false, true])(
    "preserves always-on-top %s through a build and sanitize round trip",
    (alwaysOnTop) => {
      const built = buildMinimalPersistedAppData({ alwaysOnTop });

      expect(sanitizePersistedAppData(built)?.alwaysOnTop).toBe(alwaysOnTop);
    },
  );

  it("always includes the current V1 to V2 upgrade preference", () => {
    const preferences = {
      selectedStyle: "custom" as const,
      customValues: {
        minimumSustainGapMs: 333,
        releaseLeadMs: 22,
        restGapThresholdMs: 1444,
        maxDurationMs: 1333,
        finalGroupDurationMs: 444,
      },
    };
    const result = buildMinimalPersistedAppData({
      v1ToV2UpgradePreferences: preferences,
    });

    expect(result.v1ToV2UpgradePreferences).toEqual(preferences);
    expect(
      sanitizePersistedAppData(JSON.parse(JSON.stringify(result)))
        ?.v1ToV2UpgradePreferences,
    ).toEqual(preferences);
  });

  it("persists the managed imported-score directory without a version bump", () => {
    const result = buildMinimalPersistedAppData({
      importedScoreStoragePath: "C:\\App\\imported-scores",
    });

    expect(result.appDataVersion).toBe(appDataVersion);
    expect(result.importedScoreStoragePath).toBe("C:\\App\\imported-scores");
    expect(sanitizePersistedAppData(result)?.importedScoreStoragePath).toBe(
      "C:\\App\\imported-scores",
    );
  });

  it("defaults confirmBeforeExit to true and preserves explicit values", () => {
    expect(buildMinimalPersistedAppData().confirmBeforeExit).toBe(true);
    expect(
      buildMinimalPersistedAppData({ confirmBeforeExit: false })
        .confirmBeforeExit,
    ).toBe(false);
  });

  it("preserves unrelated settings when updating confirmBeforeExit", () => {
    const baseSettings = {
      language: "en-US" as const,
      librarySongs: [createLocalLibrarySong("local-preserved")],
      playbackMode: "repeat-all" as const,
    };
    const before = buildMinimalPersistedAppData(baseSettings);
    const after = buildMinimalPersistedAppData({
      ...baseSettings,
      confirmBeforeExit: false,
    });

    expect({ ...after, confirmBeforeExit: true }).toEqual(before);
  });

  it("keeps valid library songs and collection references", () => {
    const songA = createLocalLibrarySong("local-1");
    const songB = createLocalLibrarySong("local-2");
    const playlist = createPlaylist("playlist-a", ["local-1", "local-2"]);

    const result = buildMinimalPersistedAppData({
      librarySongs: [songA, songB],
      likedSongs: [{ likedAt: 10, songId: "local-1" }],
      playlists: [playlist],
      selectedPlaylistId: "playlist-a",
      selectedSongIndex: 1,
    });

    expect(result.library.librarySongs).toEqual([songA, songB]);
    expect(result.library.likedSongs).toEqual([
      { likedAt: 10, songId: "local-1" },
    ]);
    expect(result.library.playlists[0]?.songIds).toEqual([
      "local-1",
      "local-2",
    ]);
    expect(result.library.selectedPlaylistId).toBe("playlist-a");
    expect(result.library.selectedSongIndex).toBe(1);
  });

  it("keeps built-in collection references when the built-in catalog is unavailable", () => {
    const saved = buildMinimalPersistedAppData({
      librarySongs: [createLocalLibrarySong("local-1")],
      likedSongs: [
        { likedAt: 10, songId: "local-1" },
        { likedAt: 11, songId: "builtin:missing:0" },
      ],
      playlists: [
        createPlaylist("playlist-a", [
          "builtin:missing:0",
          "deleted-local",
        ]),
      ],
      selectedPlaylistId: "playlist-a",
    });

    expect(saved.library.likedSongs).toEqual([
      { likedAt: 10, songId: "local-1" },
      { likedAt: 11, songId: "builtin:missing:0" },
    ]);
    expect(saved.library.playlists[0]?.songIds).toEqual([
      "builtin:missing:0",
    ]);
  });

  it("prunes stale built-in collection references when the catalog is available", () => {
    const saved = buildMinimalPersistedAppData({
      librarySongs: [createLocalLibrarySong("local-1")],
      likedSongs: [
        { likedAt: 10, songId: "builtin:present:0" },
        { likedAt: 11, songId: "builtin:stale:0" },
      ],
      validCollectionSongIds: ["local-1", "builtin:present:0"],
    });

    expect(saved.library.likedSongs).toEqual([
      { likedAt: 10, songId: "builtin:present:0" },
    ]);
  });

  it("persists normal local metadata without songNotes", () => {
    const song = createLocalLibrarySong("local-1");

    const result = buildMinimalPersistedAppData({
      librarySongs: [song],
    });

    expect(result.library.librarySongs[0]).toEqual(song);
    expect(JSON.stringify(result.library.librarySongs[0])).not.toContain(
      "songNotes",
    );
  });

  it("round-trips original source metadata without deriving it from internal formatVersion", () => {
    const metadata = createLocalSongMetadata(createTestSong(), {
      arranger: "Arranger",
      author: "Author",
      sourceBpm: 104,
      sourceFormat: "skysheet",
      sourceVariant: "composed",
      sourceVersion: 5,
    });
    const song = {
      id: "local-source-info",
      importedAt: 1,
      metadata,
      source: "local-import" as const,
    };
    const saved = buildMinimalPersistedAppData({ librarySongs: [song] });
    const restored = sanitizePersistedAppData(JSON.parse(JSON.stringify(saved)));

    expect(restored?.library.librarySongs[0]?.metadata).toEqual(metadata);
    expect(metadata.formatVersion).toBe(1);
    expect(metadata.sourceFormat).toBe("skysheet");
    expect(metadata.longNoteCount).toBe(0);

    const oldRaw = JSON.parse(JSON.stringify(saved));
    for (const field of [
      "arranger",
      "author",
      "longNoteCount",
      "sourceBpm",
      "sourceFormat",
      "sourceVariant",
      "sourceVersion",
    ]) {
      delete oldRaw.library.librarySongs[0].metadata[field];
    }
    const oldRestored = sanitizePersistedAppData(oldRaw);
    expect(oldRestored?.library.librarySongs[0]?.metadata.sourceFormat)
      .toBeUndefined();
    expect(oldRestored?.library.librarySongs[0]?.metadata.sourceBpm)
      .toBeUndefined();
    expect(oldRestored?.library.librarySongs[0]?.metadata.formatVersion).toBe(1);
  });

  it("never serializes a file-loaded song from the runtime cache", () => {
    const loader = new ImportedScoreSongLoader();
    const loadedSong = createTestSong("Loaded From File");
    const librarySong: LocalLibrarySong = {
      id: "local-cached",
      importedAt: 1,
      metadata: createLocalSongMetadata(loadedSong),
      source: "local-import",
    };

    loader.seed(librarySong.id, loadedSong);
    const result = buildMinimalPersistedAppData({
      librarySongs: [librarySong],
    });

    expect(loader.getCachedSong(librarySong.id)).toBe(loadedSong);
    expect(JSON.stringify(result)).not.toContain("songNotes");
  });

  it("keeps complete songs only in migration fallback records", () => {
    const fallbackSong = createTestSong("Recovery");
    const result = buildMinimalPersistedAppData({
      librarySongs: [createLocalLibrarySong("local-1")],
      migrationFallbackSongs: { "local-1": fallbackSong },
    });

    expect(result.library.migrationFallbackSongs?.["local-1"]).toEqual(
      fallbackSong,
    );
    expect(result.library.librarySongs[0]?.metadata.name).toBe("Recovery");
  });

  it("removes invalid liked and playlist references", () => {
    const result = buildMinimalPersistedAppData({
      librarySongs: [createLocalLibrarySong("local-1")],
      likedSongs: [
        { likedAt: 10, songId: "local-1" },
        { likedAt: 11, songId: "missing-song" },
      ],
      playlists: [createPlaylist("playlist-a", ["local-1", "missing-song"])],
    });

    expect(result.library.likedSongs).toEqual([
      { likedAt: 10, songId: "local-1" },
    ]);
    expect(result.library.playlists[0]?.songIds).toEqual(["local-1"]);
  });

  it("normalizes playback settings", () => {
    const result = buildMinimalPersistedAppData({
      noteIntervalDelayMs: -999,
      playbackSpeed: 99,
    });

    expect(result.playbackSettings.noteIntervalDelayMs).toBe(
      noteIntervalDelayLimits.min,
    );
    expect(result.playbackSettings.playbackSpeed).toBe(playbackSpeedLimits.max);
  });
});

describe("UI size persistence", () => {
  it("defaults new app data to 110%", () => {
    expect(buildMinimalPersistedAppData().uiScale).toBe(defaultUiScale);
    expect(defaultUiScale).toBe(1.1);
  });

  it.each([1, 1.1, 1.2] as const)(
    "saves and restores %s across a JSON round trip",
    (uiScale) => {
      const saved = JSON.parse(
        JSON.stringify(buildMinimalPersistedAppData({ uiScale })),
      );

      expect(saved.uiScale).toBe(uiScale);
      expect(sanitizePersistedAppData(saved)?.uiScale).toBe(uiScale);
    },
  );

  it("defaults old data without a UI size", () => {
    const oldData: Record<string, unknown> = {
      ...buildMinimalPersistedAppData(),
    };
    delete oldData.uiScale;

    expect(sanitizePersistedAppData(oldData)?.uiScale).toBe(defaultUiScale);
  });

  it.each([1.15, 2, "1.2", null, -1])(
    "replaces the invalid stored UI size %s with the default",
    (uiScale) => {
      expect(
        sanitizePersistedAppData({
          ...buildMinimalPersistedAppData(),
          uiScale,
        })?.uiScale,
      ).toBe(defaultUiScale);
    },
  );

  it("does not change unrelated settings", () => {
    const sanitized = sanitizePersistedAppData({
      ...buildMinimalPersistedAppData({
        accentColor: "#12abef",
        alwaysOnTop: true,
      }),
      uiScale: "bad",
    });

    expect(sanitized?.accentColor).toBe("#12abef");
    expect(sanitized?.alwaysOnTop).toBe(true);
  });
});

describe("library sorting persistence", () => {
  it.each([1, 2, 3])("loads old version %s without sorting preferences", version => {
    const old = buildMinimalPersistedAppData();
    delete old.library.sorting;
    const restored = sanitizePersistedAppData({ ...old, appDataVersion: version });
    expect(restored?.library.sorting).toEqual({});
    expect(restored?.appDataVersion).toBe(appDataVersion);
  });

  it("round-trips per-category and per-playlist preferences with one playlist manual order source", () => {
    const songs = [createLocalLibrarySong("local-a"), createLocalLibrarySong("local-b")];
    const saved = buildMinimalPersistedAppData({
      accentColor: "#12abef", uiScale: 1.2,
      librarySongs: songs,
      likedSongs: [{ songId: "local-a", likedAt: 10 }],
      playlists: [createPlaylist("one", ["local-b", "local-a"]), createPlaylist("two", ["local-a", "local-b"])],
      validCollectionSongIds: ["local-a", "local-b", "builtin:x"],
      librarySorting: {
        "local-imports": { mode: "name-desc", customOrder: ["local-b", "local-a"] },
        "built-in": { mode: "custom", customOrder: ["builtin:x"] },
        liked: { mode: "added-desc", customOrder: ["local-a"] },
        "playlist:one": { mode: "duration-desc", customOrder: ["local-a", "local-b"] },
        "playlist:two": { mode: "custom", customOrder: [] },
      },
    });
    const restored = sanitizePersistedAppData(JSON.parse(JSON.stringify(saved)))!;
    expect(restored.library.sorting).toEqual(saved.library.sorting);
    expect(restored.library.sorting?.["playlist:one"].customOrder).toEqual([]);
    expect(restored.library.playlists.map(playlist => playlist.songIds)).toEqual([["local-b", "local-a"], ["local-a", "local-b"]]);
    expect(restored.library.librarySongs).toEqual(saved.library.librarySongs);
    expect(restored.library.likedSongs).toEqual(saved.library.likedSongs);
    expect(restored.uiScale).toBe(1.2);
    expect(restored.accentColor).toBe("#12abef");
    const items = restored.library.librarySongs.map((librarySong, songIndex) => ({ librarySong, songIndex, isLiked: false }));
    expect(sortLibraryItems(items, "custom", restored.library.sorting?.["local-imports"].customOrder)
      .map(item => item.librarySong.id)).toEqual(["local-b", "local-a"]);
  });

  it("removes deleted IDs and playlist preferences when saving, retaining new songs in base order", () => {
    const saved = buildMinimalPersistedAppData({
      librarySongs: [createLocalLibrarySong("local-a"), createLocalLibrarySong("local-new")],
      librarySorting: {
        "local-imports": { mode: "custom", customOrder: ["deleted", "local-a", "local-a"] },
        "playlist:deleted": { mode: "name-asc", customOrder: [] },
      },
    });
    expect(saved.library.sorting).toEqual({ "local-imports": { mode: "custom", customOrder: ["local-a"] } });
    const items = saved.library.librarySongs.map((librarySong, songIndex) => ({ librarySong, songIndex, isLiked: false }));
    expect(sortLibraryItems(items, "custom", saved.library.sorting?.["local-imports"].customOrder)
      .map(item => item.librarySong.id)).toEqual(["local-a", "local-new"]);
  });
});

describe("sanitizePersistedAppData current version", () => {
  it("defaults old data without an accent color", () => {
    const oldData: Record<string, unknown> = {
      ...buildMinimalPersistedAppData(),
    };
    delete oldData.accentColor;

    expect(sanitizePersistedAppData(oldData)?.accentColor).toBe(
      defaultAccentColor,
    );
  });

  it("preserves and normalizes a valid custom accent color", () => {
    expect(
      sanitizePersistedAppData({
        ...buildMinimalPersistedAppData(),
        accentColor: "#FF00AA",
      })?.accentColor,
    ).toBe("#ff00aa");
  });

  it("replaces an invalid persisted accent color with the default", () => {
    expect(
      sanitizePersistedAppData({
        ...buildMinimalPersistedAppData(),
        accentColor: "var(--whatever)",
      })?.accentColor,
    ).toBe(defaultAccentColor);
  });

  it.each([1, 2, 3] as const)(
    "loads old version-%s data without preferences as Connected",
    (version) => {
      const result = sanitizePersistedAppData({
        appDataVersion: version,
        library: version === 1 ? { importedSongs: [] } : { librarySongs: [] },
      });

      expect(result?.v1ToV2UpgradePreferences).toEqual(
        createDefaultV1ToV2UpgradePreferences(),
      );
      expect(result?.appDataVersion).toBe(3);
      expect(result?.alwaysOnTop).toBe(false);
    },
  );

  it("preserves a valid persisted preset preference", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      v1ToV2UpgradePreferences: {
        selectedStyle: "conservative",
        customValues: V1_TO_V2_SUSTAIN_STYLE_PRESETS.connected,
      },
    });

    expect(result?.v1ToV2UpgradePreferences).toEqual({
      selectedStyle: "conservative",
      customValues: V1_TO_V2_SUSTAIN_STYLE_PRESETS.connected,
    });
  });

  it("migrates legacy shortcut strings to scoped bindings", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: "ArrowRight",
        pauseResume: "Space",
        stop: "F9",
      },
    });

    expect(result?.playbackShortcuts).toEqual(defaultPlaybackShortcuts);
  });

  it("migrates the three old structured defaults by action identity", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: { code: "ArrowRight", scope: "in-app" },
        pauseResume: { code: "Space", scope: "in-app" },
        stop: { code: "F9", scope: "global" },
      },
    });

    expect(result?.playbackShortcuts).toEqual(defaultPlaybackShortcuts);
  });

  it("loads missing and explicit-null Manual Step shortcuts as unbound", () => {
    const missing = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: defaultPlaybackShortcuts.next,
        pauseResume: defaultPlaybackShortcuts.pauseResume,
        stop: defaultPlaybackShortcuts.stop,
      },
    });
    const explicitNull = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        ...defaultPlaybackShortcuts,
        manualStep: null,
      },
    });

    expect(missing?.playbackShortcuts.manualStep).toBeNull();
    expect(explicitNull?.playbackShortcuts.manualStep).toBeNull();
  });

  it("preserves valid global and in-app Manual Step bindings", () => {
    const global = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        manualStep: {
          alt: false,
          code: "KeyM",
          ctrl: true,
          shift: false,
          scope: "global",
        },
      },
    });
    const inApp = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        manualStep: {
          alt: true,
          code: "KeyQ",
          ctrl: false,
          shift: true,
          scope: "in-app",
        },
      },
    });

    expect(global?.playbackShortcuts.manualStep).toEqual({
      alt: false,
      code: "KeyM",
      ctrl: true,
      shift: false,
      scope: "global",
    });
    expect(inApp?.playbackShortcuts.manualStep).toEqual({
      alt: true,
      code: "KeyQ",
      ctrl: false,
      shift: true,
      scope: "in-app",
    });
  });

  it.each([
    ["empty code", { code: "", scope: "global" }],
    ["modifier-only code", { code: "ControlLeft", scope: "global" }],
    ["invalid scope", { code: "KeyM", scope: "invalid" }],
    ["legacy string", "KeyM"],
  ])("falls back to null for invalid Manual Step data: %s", (_, manualStep) => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: { manualStep },
    });

    expect(result?.playbackShortcuts.manualStep).toBeNull();
  });

  it("round-trips null and valid Manual Step bindings", () => {
    const unbound = buildMinimalPersistedAppData({
      playbackShortcuts: defaultPlaybackShortcuts,
    });
    const configured = buildMinimalPersistedAppData({
      playbackShortcuts: {
        ...defaultPlaybackShortcuts,
        manualStep: {
          alt: false,
          code: "F8",
          ctrl: false,
          shift: false,
          scope: "global",
        },
      },
    });

    expect(
      sanitizePersistedAppData(unbound)?.playbackShortcuts.manualStep,
    ).toBeNull();
    expect(
      sanitizePersistedAppData(configured)?.playbackShortcuts.manualStep,
    ).toEqual(configured.playbackShortcuts.manualStep);
    expect(appDataVersion).toBe(3);
  });

  it("sanitizes shortcut binding codes and scopes independently", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: { code: "KeyN", scope: "global" },
        pauseResume: { code: "", scope: "bad" },
        stop: { code: "F8", scope: "in-app" },
      },
    });

    expect(result?.playbackShortcuts).toEqual({
      manualStep: null,
      next: {
        alt: false,
        code: "KeyN",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
      pauseResume: defaultPlaybackShortcuts.pauseResume,
      stop: {
        alt: false,
        code: "F8",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
    });
  });

  it("falls back safely for persisted Meta modifier primary codes", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: { code: "MetaRight", scope: "global" },
        pauseResume: { code: "MetaLeft", scope: "in-app" },
        stop: { code: "F8", scope: "in-app" },
      },
    });

    expect(result?.playbackShortcuts).toEqual({
      manualStep: null,
      next: defaultPlaybackShortcuts.next,
      pauseResume: defaultPlaybackShortcuts.pauseResume,
      stop: {
        alt: false,
        code: "F8",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
    });
  });

  it("downgrades persisted unsafe global bindings before registration", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: { code: "ArrowRight", scope: "global" },
        pauseResume: { code: "Space", scope: "global" },
        stop: { code: "Digit9", scope: "global" },
      },
    });

    expect(result?.playbackShortcuts).toEqual({
      manualStep: null,
      next: {
        alt: false,
        code: "ArrowRight",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
      pauseResume: {
        alt: false,
        code: "Space",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
      stop: {
        alt: false,
        code: "Digit9",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
    });
  });

  it("preserves legacy custom shortcuts and valid bare function keys", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      playbackShortcuts: {
        next: { code: "KeyN", scope: "in-app" },
        pauseResume: { code: "F2", scope: "global" },
        stop: { code: "KeyS", scope: "global" },
      },
    });

    expect(result?.playbackShortcuts).toEqual({
      manualStep: null,
      next: {
        alt: false,
        code: "KeyN",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
      pauseResume: {
        alt: false,
        code: "F2",
        ctrl: false,
        shift: false,
        scope: "global",
      },
      stop: {
        alt: false,
        code: "KeyS",
        ctrl: false,
        shift: false,
        scope: "in-app",
      },
    });
  });

  it("preserves structured combinations without mutating persisted input", () => {
    const raw = {
      appDataVersion,
      alwaysOnTop: true,
      language: "en-US",
      library: {},
      playbackSettings: {
        isShuffleEnabled: true,
        noteIntervalDelayMs: 123,
        playbackMode: "repeat-all",
        playbackSpeed: 1.17,
        previewAudio: { volume: 38, muted: false, instrumentId: "f".repeat(32) },
      },
      playbackShortcuts: {
        next: {
          alt: true,
          code: "ArrowRight",
          ctrl: false,
          shift: true,
          scope: "global",
        },
      },
    } as const;
    const snapshot = structuredClone(raw);
    const result = sanitizePersistedAppData(raw);

    expect(raw).toEqual(snapshot);
    expect(result?.playbackShortcuts.next).toEqual(raw.playbackShortcuts.next);
    expect(result?.playbackSettings).toEqual(raw.playbackSettings);
    expect(sanitizePersistedAppData({
      ...raw, playbackSettings: { previewAudio: { volume: 190, muted: "false", instrumentId: "../outside" } },
    })?.playbackSettings.previewAudio).toEqual({ volume: 100, muted: true });
    expect(sanitizePersistedAppData({
      ...raw, playbackSettings: { previewAudio: { volume: 38, muted: false, instrumentId: "violin" } },
    })?.playbackSettings.previewAudio).toEqual({ volume: 38, muted: false });
    expect(result?.alwaysOnTop).toBe(true);
    expect(result?.language).toBe("en-US");
  });

  it("returns null for non-object input", () => {
    expect(sanitizePersistedAppData(null)).toBeNull();
    expect(sanitizePersistedAppData("bad")).toBeNull();
  });

  it("returns null for unsupported appDataVersion", () => {
    expect(sanitizePersistedAppData({ appDataVersion: 999 })).toBeNull();
  });

  it("accepts current appDataVersion and fills defaults", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      language: "zh-CN",
      keyMapping: {},
      playbackShortcuts: {},
      playbackSettings: {},
      library: {
        librarySongs: [],
        likedSongs: [],
        playlists: [],
        selectedLibraryCategory: "local-imports",
        selectedPlaylistId: null,
        selectedSongIndex: null,
      },
    });

    expect(result).not.toBeNull();
    expect(result?.appDataVersion).toBe(appDataVersion);
    expect(result?.language).toBe("zh-CN");
    expect(result?.keyMapping).toEqual(defaultKeyMapping);
    expect(result?.playbackShortcuts).toEqual(defaultPlaybackShortcuts);
    expect(result?.playbackSettings).toEqual({
      isShuffleEnabled: false,
      noteIntervalDelayMs: defaultNoteIntervalDelayMs,
      playbackMode: defaultPlaybackMode,
      playbackSpeed: defaultPlaybackSpeed,
    });
    expect(result?.confirmBeforeExit).toBe(true);
    expect(result?.library.librarySongs).toEqual([]);
  });

  it("falls back to zh-CN for invalid language", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      language: "bad",
      library: {},
    });

    expect(result?.language).toBe("zh-CN");
  });

  it("sanitizes the exit confirmation preference", () => {
    expect(
      sanitizePersistedAppData({
        appDataVersion,
        confirmBeforeExit: true,
        library: {},
      })?.confirmBeforeExit,
    ).toBe(true);
    expect(
      sanitizePersistedAppData({
        appDataVersion,
        confirmBeforeExit: false,
        library: {},
      })?.confirmBeforeExit,
    ).toBe(false);
    expect(
      sanitizePersistedAppData({
        appDataVersion,
        confirmBeforeExit: "no",
        library: {},
      })?.confirmBeforeExit,
    ).toBe(true);
  });

  it("clears an invalid selectedSongIndex", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [createLocalLibrarySong("local-1")],
        selectedSongIndex: 99,
      },
    });

    expect(result?.library.selectedSongIndex).toBeNull();
  });

  it("falls back safely for an invalid selectedPlaylistId", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        playlists: [createPlaylist("playlist-a")],
        selectedPlaylistId: "missing",
      },
    });

    expect(result?.library.selectedPlaylistId).toBe("playlist-a");
  });
});

describe("sanitizePersistedAppData sustainTailMs", () => {
  function sanitizeWithSustainTail(sustainTailMs: unknown) {
    const librarySong = createLocalLibrarySong("local-sustain");

    return sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [
          {
            ...librarySong,
            metadata: { ...librarySong.metadata, sustainTailMs },
          },
        ],
      },
    });
  }

  it("keeps a valid sustainTailMs", () => {
    const result = sanitizeWithSustainTail(1200);

    expect(result?.library.librarySongs[0]?.metadata.sustainTailMs).toBe(1200);
  });

  it("drops songs with an invalid sustainTailMs", () => {
    expect(sanitizeWithSustainTail(-1)?.library.librarySongs).toEqual([]);
    expect(sanitizeWithSustainTail("bad")?.library.librarySongs).toEqual([]);
    expect(sanitizeWithSustainTail(Number.NaN)?.library.librarySongs).toEqual(
      [],
    );
  });

  it("restores metadata without sustainTailMs unchanged", () => {
    const librarySong = createLocalLibrarySong("local-plain");
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: { librarySongs: [librarySong] },
    });

    expect(
      result?.library.librarySongs[0]?.metadata.sustainTailMs,
    ).toBeUndefined();
  });
});

describe("sanitizePersistedAppData contentFingerprint", () => {
  function sanitizeWithContentFingerprint(contentFingerprint: unknown) {
    const librarySong = createLocalLibrarySong("local-content");

    return sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [
          {
            ...librarySong,
            metadata: {
              ...librarySong.metadata,
              contentFingerprint,
            },
          },
        ],
      },
    });
  }

  it("preserves a non-empty content fingerprint", () => {
    expect(
      sanitizeWithContentFingerprint("content-1")?.library.librarySongs[0]
        ?.metadata.contentFingerprint,
    ).toBe("content-1");
  });

  it.each([
    [true, true],
    [false, false],
    ["true", false],
    [1, false],
    [null, false],
  ])("sanitizes always-on-top value %p to %s", (alwaysOnTop, expected) => {
    expect(
      sanitizePersistedAppData({
        alwaysOnTop,
        appDataVersion,
        library: {},
      })?.alwaysOnTop,
    ).toBe(expected);
  });

  it("does not mutate raw always-on-top app data", () => {
    const rawData = {
      alwaysOnTop: true,
      appDataVersion,
      library: {},
    };
    const snapshot = structuredClone(rawData);

    sanitizePersistedAppData(rawData);

    expect(rawData).toEqual(snapshot);
  });

  it.each(["", 12, null])(
    "discards invalid value %p without deleting the song",
    (contentFingerprint) => {
      const result = sanitizeWithContentFingerprint(contentFingerprint);

      expect(result?.library.librarySongs).toHaveLength(1);
      expect(
        result?.library.librarySongs[0]?.metadata.contentFingerprint,
      ).toBeUndefined();
    },
  );

  it("keeps legacy metadata with no content fingerprint", () => {
    const librarySong = createLocalLibrarySong("local-legacy-content");
    const { contentFingerprint: _removed, ...legacyMetadata } =
      librarySong.metadata;
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [{ ...librarySong, metadata: legacyMetadata }],
      },
    });

    expect(result?.library.librarySongs).toHaveLength(1);
    expect(
      result?.library.librarySongs[0]?.metadata.contentFingerprint,
    ).toBeUndefined();
  });
});

describe("sanitizePersistedAppData noteGroupMaxHoldMs", () => {
  function sanitizeWithHolds(noteGroupMaxHoldMs: unknown) {
    const librarySong = createLocalLibrarySong("local-holds");

    return sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [
          {
            ...librarySong,
            metadata: { ...librarySong.metadata, noteGroupMaxHoldMs },
          },
        ],
      },
    });
  }

  it("keeps a complete valid aligned hold array", () => {
    const result = sanitizeWithHolds([0, 60000]);

    expect(
      result?.library.librarySongs[0]?.metadata.noteGroupMaxHoldMs,
    ).toEqual([0, 60000]);
  });

  it.each([
    [[0]],
    [[0, -1]],
    [[0, 60001]],
    [[0, Number.NaN]],
    [[0, Number.POSITIVE_INFINITY]],
    ["bad"],
  ])("drops malformed hold metadata without dropping the song: %p", (holds) => {
    const result = sanitizeWithHolds(holds);

    expect(result?.library.librarySongs).toHaveLength(1);
    expect(
      result?.library.librarySongs[0]?.metadata.noteGroupMaxHoldMs,
    ).toBeUndefined();
  });

  it("keeps legacy metadata that has no hold array", () => {
    const librarySong = createLocalLibrarySong("local-legacy-holds");
    const { noteGroupMaxHoldMs: _removed, ...legacyMetadata } =
      librarySong.metadata;
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [{ ...librarySong, metadata: legacyMetadata }],
      },
    });

    expect(result?.library.librarySongs).toHaveLength(1);
    expect(
      result?.library.librarySongs[0]?.metadata.noteGroupMaxHoldMs,
    ).toBeUndefined();
  });
});

describe("sanitizePersistedAppData migration fallback songs", () => {
  function sanitizeFallbackSong(song: unknown) {
    const librarySong = createLocalLibrarySong("local-fallback-v2");

    return sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [librarySong],
        migrationFallbackSongs: { [librarySong.id]: song },
      },
    });
  }

  it("upgrades a missing marker with valid duration to v2", () => {
    const song = {
      ...createTestSong("Unversioned V2"),
      songNotes: [{ time: 0, key: "Key0", duration: 1500 }],
    };
    const result = sanitizeFallbackSong(song);
    const fallback =
      result?.library.migrationFallbackSongs?.["local-fallback-v2"];

    expect(fallback?.formatVersion).toBe(2);
    expect(fallback?.songNotes[0]?.duration).toBe(1500);
  });

  it("removes duration fields from explicit v1 fallback songs", () => {
    const result = sanitizeFallbackSong({
      ...createTestSong("Explicit V1"),
      formatVersion: 1,
      songNotes: [{ time: 0, key: "Key0", duration: 1500 }],
    });
    const fallback =
      result?.library.migrationFallbackSongs?.["local-fallback-v2"];

    expect(fallback?.formatVersion).toBe(1);
    expect(fallback?.songNotes[0]?.duration).toBeUndefined();
  });

  it("preserves explicit v2 duration", () => {
    const result = sanitizeFallbackSong({
      ...createTestSong("Explicit V2"),
      formatVersion: 2,
      songNotes: [{ time: 0, key: "Key0", duration: 60000 }],
    });
    const fallback =
      result?.library.migrationFallbackSongs?.["local-fallback-v2"];

    expect(fallback?.formatVersion).toBe(2);
    expect(fallback?.songNotes[0]?.duration).toBe(60000);
  });

  it.each([3, "2", null])(
    "omits invalid version %p without deleting valid metadata",
    (formatVersion) => {
      const result = sanitizeFallbackSong({
        ...createTestSong("Invalid Version"),
        formatVersion,
      });

      expect(result?.library.librarySongs).toHaveLength(1);
      expect(result?.library.migrationFallbackSongs).toBeUndefined();
    },
  );

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, 60001])(
    "omits invalid unversioned duration %p without deleting valid metadata",
    (duration) => {
      const result = sanitizeFallbackSong({
        ...createTestSong("Invalid Duration"),
        songNotes: [{ time: 0, key: "Key0", duration }],
      });

      expect(result?.library.librarySongs).toHaveLength(1);
      expect(result?.library.migrationFallbackSongs).toBeUndefined();
    },
  );
});

describe("sanitizePersistedAppData legacy v1 migration", () => {
  it("migrates v1 importedSongs to current librarySongs", () => {
    const result = sanitizePersistedAppData({
      appDataVersion: 1,
      language: "zh-CN",
      keyMapping: {},
      playbackShortcuts: {},
      playbackSettings: {},
      library: {
        importedSongs: [createTestSong("Legacy Song")],
        likedSongs: [],
        playlists: [],
        selectedLibraryCategory: "local-imports",
        selectedPlaylistId: null,
        selectedSongIndex: 0,
      },
    });

    expect(result).not.toBeNull();
    expect(result?.appDataVersion).toBe(appDataVersion);
    expect(result?.library.librarySongs).toHaveLength(1);
    expect(result?.library.librarySongs[0]?.source).toBe("local-import");
    expect(result?.library.librarySongs[0]?.metadata.name).toBe("Legacy Song");
    const legacyId = result?.library.librarySongs[0]?.id;
    expect(legacyId).toMatch(/^legacy-0-/);
    expect(result?.library.migrationFallbackSongs?.[legacyId ?? ""]).toEqual(
      createTestSong("Legacy Song"),
    );
    expect(result?.library.selectedSongIndex).toBe(0);
    expect(result?.playbackShortcuts.manualStep).toBeNull();
  });

  it("ignores invalid imported songs during v1 migration", () => {
    const result = sanitizePersistedAppData({
      appDataVersion: 1,
      library: {
        importedSongs: [createTestSong("Valid Song"), { name: "bad" }, null],
      },
    });

    expect(result?.library.librarySongs).toHaveLength(1);
    expect(result?.library.librarySongs[0]?.metadata.name).toBe("Valid Song");
  });
});

describe("sanitizePersistedAppData v2 migration", () => {
  it("converts complete v2 songs to metadata plus recovery candidates", () => {
    const song = createTestSong("V2 Song");
    const result = sanitizePersistedAppData({
      appDataVersion: 2,
      language: "en-US",
      library: {
        librarySongs: [createV2LibrarySong("local-v2", song)],
        likedSongs: [{ likedAt: 5, songId: "local-v2" }],
        playlists: [createPlaylist("playlist-a", ["local-v2"])],
        selectedSongIndex: 0,
      },
    });

    expect(result?.library.librarySongs).toEqual([
      {
        id: "local-v2",
        importedAt: 123,
        metadata: createLocalSongMetadata(song),
        source: "local-import",
      },
    ]);
    expect(result?.library.migrationFallbackSongs).toEqual({
      "local-v2": song,
    });
    expect(result?.library.likedSongs).toEqual([
      { likedAt: 5, songId: "local-v2" },
    ]);
    expect(result?.library.playlists[0]?.songIds).toEqual(["local-v2"]);
    expect(result?.library.selectedSongIndex).toBe(0);
    expect(result?.language).toBe("en-US");
    expect(result?.playbackShortcuts.manualStep).toBeNull();
  });
});

describe("sanitizePersistedAppData v3 recovery", () => {
  it.each([1, 2])("preserves metadata format version %s", (formatVersion) => {
    const librarySong = createLocalLibrarySong();
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [
          {
            ...librarySong,
            metadata: { ...librarySong.metadata, formatVersion },
          },
        ],
      },
    });

    expect(result?.library.librarySongs[0]?.metadata.formatVersion).toBe(
      formatVersion,
    );
  });

  it("keeps metadata without a format version valid", () => {
    const librarySong = createLocalLibrarySong();
    const { formatVersion: _formatVersion, ...metadata } = librarySong.metadata;
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: { librarySongs: [{ ...librarySong, metadata }] },
    });

    expect(result?.library.librarySongs).toHaveLength(1);
    expect(
      result?.library.librarySongs[0]?.metadata.formatVersion,
    ).toBeUndefined();
  });

  it.each([3, "2", null, Number.NaN])(
    "omits malformed metadata format version %p without deleting the song",
    (formatVersion) => {
      const librarySong = createLocalLibrarySong();
      const result = sanitizePersistedAppData({
        appDataVersion,
        library: {
          librarySongs: [
            {
              ...librarySong,
              metadata: { ...librarySong.metadata, formatVersion },
            },
          ],
        },
      });

      expect(result?.library.librarySongs).toHaveLength(1);
      expect(
        result?.library.librarySongs[0]?.metadata.formatVersion,
      ).toBeUndefined();
    },
  );

  it("does not create recovery songs for metadata-only input", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [createLocalLibrarySong("local-clean")],
      },
    });

    expect(result?.library.migrationFallbackSongs).toBeUndefined();
  });

  it("recomputes metadata from a valid fallback and ignores orphans", () => {
    const fallbackSong = createTestSong("Recovery Truth");
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [createLocalLibrarySong("local-recovery")],
        migrationFallbackSongs: {
          "local-orphan": createTestSong("Orphan"),
          "local-recovery": fallbackSong,
        },
      },
    });

    expect(result?.library.librarySongs[0]?.metadata).toEqual(
      createLocalSongMetadata(fallbackSong),
    );
    expect(result?.library.migrationFallbackSongs).toEqual({
      "local-recovery": fallbackSong,
    });
  });

  it("rebuilds invalid metadata from a valid fallback without losing the entry", () => {
    const fallbackSong = createTestSong("Recovered Song");
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [
          {
            id: "local-1",
            importedAt: 123,
            metadata: { name: "incomplete" },
            source: "local-import",
          },
        ],
        migrationFallbackSongs: { "local-1": fallbackSong },
      },
    });

    expect(result?.library.librarySongs).toEqual([
      {
        id: "local-1",
        importedAt: 123,
        metadata: createLocalSongMetadata(fallbackSong),
        source: "local-import",
      },
    ]);
    expect(result?.library.migrationFallbackSongs).toEqual({
      "local-1": fallbackSong,
    });
  });

  it("keeps valid metadata when the corresponding fallback is invalid", () => {
    const librarySong = createLocalLibrarySong("local-valid");
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [librarySong],
        migrationFallbackSongs: {
          "local-valid": { name: "broken fallback" },
        },
      },
    });

    expect(result?.library.librarySongs).toEqual([librarySong]);
    expect(result?.library.migrationFallbackSongs).toBeUndefined();
  });

  it("drops an entry when both metadata and fallback are invalid", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {
        librarySongs: [
          {
            id: "local-invalid",
            importedAt: 1,
            metadata: { name: "incomplete" },
            source: "local-import",
          },
        ],
        migrationFallbackSongs: {
          "local-invalid": { name: "broken fallback" },
        },
      },
    });

    expect(result?.library.librarySongs).toEqual([]);
    expect(result?.library.migrationFallbackSongs).toBeUndefined();
  });

  it("sanitizes 3000 metadata entries without invoking a file loader", () => {
    const fileLoader = vi.fn();
    const librarySongs = Array.from({ length: 3000 }, (_, index) =>
      createLocalLibrarySong(`local-${index}`),
    );
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: { librarySongs },
    });

    expect(result?.library.librarySongs).toHaveLength(3000);
    expect(fileLoader).not.toHaveBeenCalled();
    expect(JSON.stringify(result?.library.librarySongs)).not.toContain(
      "songNotes",
    );
  });

  it("round trips collections, selection, language, settings, and shortcuts", () => {
    const original = buildMinimalPersistedAppData({
      isShuffleEnabled: true,
      language: "en-US",
      librarySongs: [createLocalLibrarySong("local-roundtrip")],
      likedSongs: [{ likedAt: 7, songId: "local-roundtrip" }],
      noteIntervalDelayMs: 123,
      playbackMode: "repeat-all",
      playbackShortcuts: {
        manualStep: null,
        next: {
          alt: true,
          code: "KeyN",
          ctrl: false,
          shift: true,
          scope: "global",
        },
        pauseResume: {
          alt: false,
          code: "Space",
          ctrl: true,
          shift: false,
          scope: "in-app",
        },
        stop: {
          alt: false,
          code: "F9",
          ctrl: false,
          shift: false,
          scope: "global",
        },
      },
      playbackSpeed: 1.5,
      playlists: [createPlaylist("playlist-a", ["local-roundtrip"])],
      selectedLibraryCategory: "playlists",
      selectedPlaylistId: "playlist-a",
      selectedSongIndex: 0,
    });
    const restored = sanitizePersistedAppData(
      JSON.parse(JSON.stringify(original)),
    );

    expect(restored).toEqual(original);
  });
});

describe("sanitizePersistedAppData experimental input preferences", () => {
  it("migrates legacy experimental input preferences", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      experimentalInputPreferences: {
        experimentalInputEnabled: true,
        experimentalInputMode: "target-window-message",
        selectedWindowHwnd: "123",
        selectedWindowSnapshot: {
          hwnd: "123",
          title: "Sky",
          className: "GameWindow",
          processName: "Sky.exe",
        },
        targetWindowCompatibilityProfile: "standard",
        targetWindowKeyHoldMs: 40,
        targetWindowMessageMethod: "send-message",
      },
    });

    expect(result?.experimentalInputPreferences).toEqual({
      experimentalInputEnabled: true,
      experimentalInputMode: "target-window-message",
      selectedWindowHwnd: "123",
      selectedWindowSnapshot: {
        hwnd: "123",
        title: "Sky",
        className: "GameWindow",
        processName: "Sky.exe",
      },
      targetWindowCompatibilityProfile: "legacy-activate-scan-lparam",
      targetWindowKeyHoldMs: 40,
      targetWindowMessageMethod: "post-message",
    });
  });

  it("falls back safely for invalid experimental input preferences", () => {
    const result = sanitizePersistedAppData({
      appDataVersion,
      library: {},
      experimentalInputPreferences: {
        experimentalInputEnabled: "yes",
        experimentalInputMode: "bad",
        selectedWindowHwnd: 123,
        selectedWindowSnapshot: {
          hwnd: 123,
          title: 999,
          className: null,
        },
        targetWindowCompatibilityProfile: "bad",
        targetWindowKeyHoldMs: 999,
        targetWindowMessageMethod: "bad",
      },
    });

    expect(result?.experimentalInputPreferences).toEqual({
      experimentalInputEnabled: true,
      experimentalInputMode: "target-window-message",
      selectedWindowHwnd: null,
      selectedWindowSnapshot: undefined,
      targetWindowCompatibilityProfile: "legacy-activate-scan-lparam",
      targetWindowKeyHoldMs: 200,
      targetWindowMessageMethod: "post-message",
    });
  });
});
