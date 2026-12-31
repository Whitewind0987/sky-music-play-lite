// SPDX-FileCopyrightText: 2026 Whitewind0987 and contributors
// SPDX-License-Identifier: GPL-3.0-only

import type { PreviewAudioPreferences } from "../lib/previewAudioPreferences";
import type { LibraryCategoryId } from "../components/AppShell";
import type { UiScale } from "../lib/uiScale";
import type { ThemeMode } from "../lib/theme";
import type { LibrarySortingPreferences } from "./librarySorting";
import type { LanguageCode } from "../i18n/uiText";
import type {
  ExperimentalInputMode,
  TargetWindowCompatibilityProfile,
  TargetWindowMessageMethod,
} from "./experimentalInput";
import type { KeyMapping } from "./keyMapping";
import type {
  NoteIntervalDelayMs,
  PlaybackMode,
  PlaybackSpeed,
} from "./playbackOptions";
import type { PlaybackShortcuts } from "./playbackShortcuts";
import type { V1ToV2UpgradePreferences } from "./v1ToV2Upgrade";
import type {
  LikedSongEntry,
  LocalLibrarySong,
  MigrationFallbackSongs,
  UserPlaylist,
} from "./library";

export const appDataVersion = 3;

export type ExperimentalInputPreferences = {
  experimentalInputEnabled: boolean;
  experimentalInputMode: ExperimentalInputMode;
  selectedWindowHwnd: string | null;
  selectedWindowSnapshot?: {
    className: string;
    hwnd: string;
    processName?: string;
    title: string;
  };
  targetWindowCompatibilityProfile: TargetWindowCompatibilityProfile;
  targetWindowKeyHoldMs: number;
  targetWindowMessageMethod: TargetWindowMessageMethod;
};

export type PersistedAppData = {
  accentColor: string;
  alwaysOnTop: boolean;
  appDataVersion: typeof appDataVersion;
  confirmBeforeExit: boolean;
  experimentalInputPreferences?: ExperimentalInputPreferences;
  importedScoreStoragePath?: string;
  keyMapping: KeyMapping;
  language: LanguageCode;
  library: {
    sorting?: LibrarySortingPreferences;
    librarySongs: LocalLibrarySong[];
    likedSongs: LikedSongEntry[];
    migrationFallbackSongs?: MigrationFallbackSongs;
    playlists: UserPlaylist[];
    selectedLibraryCategory: LibraryCategoryId;
    selectedPlaylistId: string | null;
    selectedSongIndex: number | null;
  };
  playbackShortcuts: PlaybackShortcuts;
  playbackSettings: {
    previewAudio?: PreviewAudioPreferences;
    isShuffleEnabled: boolean;
    noteIntervalDelayMs: NoteIntervalDelayMs;
    playbackMode: PlaybackMode;
    playbackSpeed: PlaybackSpeed;
  };
  themeMode: ThemeMode;
  uiScale?: UiScale;
  v1ToV2UpgradePreferences: V1ToV2UpgradePreferences;
};
