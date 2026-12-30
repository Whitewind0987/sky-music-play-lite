// SPDX-FileCopyrightText: 2026 Whitewind0987
// SPDX-FileCopyrightText: 2026 wjhhuizi (LemonGo)
// SPDX-License-Identifier: GPL-3.0-only

import type { Song } from "./score";

export type LibrarySongId = string;
export type LibrarySongPlayCounts = Record<LibrarySongId, number>;
export type LibrarySongSource = "built-in" | "local-import";
export type LocalLibraryGroup = "imported" | "converted";
export type ScoreSourceFormat =
  | "skystudio"
  | "scores-v2"
  | "encrypted"
  | "skysheet";
export type ScoreSourceVariant = "composed" | "recorded";
export type ScoreSourceMetadata = {
  arranger?: string;
  author?: string;
  sourceFormat?: ScoreSourceFormat;
  sourceBpm?: number;
  sourceVariant?: ScoreSourceVariant;
  sourceVersion?: number;
};
export type ScoreInfoDetails = ScoreSourceMetadata & {
  longNoteCount?: number;
};

export type LocalSongMetadata = {
  arranger?: string;
  author?: string;
  bitsPerPage: number;
  bpm: number;
  contentFingerprint?: string;
  fingerprint: string;
  formatVersion?: 1 | 2;
  isComposed: boolean;
  lastNoteTimeMs: number;
  longNoteCount?: number;
  name: string;
  noteCount: number;
  noteGroupCount: number;
  noteGroupDelaysMs?: number[];
  noteGroupMaxHoldMs?: number[];
  pitchLevel: number;
  sourceBpm?: number;
  sourceFormat?: ScoreSourceFormat;
  sourceVariant?: ScoreSourceVariant;
  sourceVersion?: number;
  sustainTailMs?: number;
};

export type BuiltInLibrarySong = {
  builtInDurationMs?: number;
  builtInFileName?: string;
  builtInFormatVersion?: 1 | 2;
  builtInNoteCount?: number;
  builtInSongIndex?: number;
  id: LibrarySongId;
  importedAt: number;
  isBuiltInLoaded?: boolean;
  song: Song;
  source: "built-in";
};

export type LocalLibrarySong = {
  id: LibrarySongId;
  importedAt: number;
  libraryGroup?: LocalLibraryGroup;
  metadata: LocalSongMetadata;
  source: "local-import";
};

export type LibrarySong = BuiltInLibrarySong | LocalLibrarySong;

export type MigrationFallbackSongs = Record<LibrarySongId, Song>;

export type LikedSongEntry = {
  likedAt: number;
  songId: LibrarySongId;
};

export type UserPlaylist = {
  createdAt: number;
  id: string;
  name: string;
  songIds: LibrarySongId[];
  updatedAt: number;
};

export type AddSongToPlaylistResult =
  | { status: "added"; message?: string }
  | { status: "duplicate"; message: string }
  | { status: "missing"; message?: string };

export type LibrarySongListItem = {
  isLiked: boolean;
  librarySong: LibrarySong;
  songIndex: number;
};
