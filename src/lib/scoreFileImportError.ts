// SPDX-FileCopyrightText: 2026 Whitewind0987 and contributors
// SPDX-License-Identifier: GPL-3.0-only

export type ScoreFileImportErrorCode =
  | "emptyFile"
  | "encryptedSongNotesDecryptFailed"
  | "decryptedSongNotesInvalid"
  | "invalidJson"
  | "topLevelNotArray"
  | "emptySongArray"
  | "songNotObject"
  | "songFieldInvalid"
  | "songNotesInvalid"
  | "noteNotObject"
  | "noteTimeInvalid"
  | "relativeTimeInvalid"
  | "noteKeyInvalid"
  | "formatVersionInvalid"
  | "noteDurationInvalid"
  | "skysheetSongTypeUnsupported"
  | "skysheetAppUnsupported"
  | "skysheetVersionUnsupported"
  | "skysheetFieldInvalid"
  | "skysheetColumnTempoInvalid"
  | "skysheetTrackInvalid"
  | "skysheetNoteInvalid"
  | "skysheetLayerInvalid"
  | "skysheetNoteUnmappable"
  | "skysheetInstrumentUnsupported"
  | "skysheetNoteDurationUnsupported"
  | "scoreFileTooLarge"
  | "skysheetTooManyTracks"
  | "skysheetTooManyNotes"
  | "skysheetTooManyColumns"
  | "skysheetBpmOutOfRange"
  | "skysheetTimeOutOfRange";

export type ScoreFileImportErrorDetails = Record<string, string | number>;

export class ScoreFileImportError extends Error {
  code: ScoreFileImportErrorCode;
  details: ScoreFileImportErrorDetails;

  constructor(
    code: ScoreFileImportErrorCode,
    details: ScoreFileImportErrorDetails = {},
  ) {
    super(code);
    this.name = "ScoreFileImportError";
    this.code = code;
    this.details = details;
  }
}
