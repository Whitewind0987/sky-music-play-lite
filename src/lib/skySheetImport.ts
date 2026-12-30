// SPDX-FileCopyrightText: 2026 Whitewind0987 and contributors
// SPDX-License-Identifier: GPL-3.0-only

import type { Note, Song } from "../types/score";
import { ScoreFileImportError } from "./scoreFileImportError";
import { MAX_EXPLICIT_NOTE_DURATION_MS } from "./scoreTiming";
import {
  MAX_SKY_SHEET_BPM,
  MAX_SKY_SHEET_COLUMNS,
  MAX_SKY_SHEET_NOTES,
  MAX_SKY_SHEET_TIME_MS,
  MAX_SKY_SHEET_TRACKS,
  MIN_SKY_SHEET_BPM,
} from "./scoreImportLimits";

const SKY_PITCHES = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

const COLUMN_TEMPO_CHANGERS = [1, 0.5, 0.25, 0.125] as const;
const SKY_CANONICAL_NOTE_NUMBERS = [
  60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84,
] as const;
const SKY_CANONICAL_NOTE_NUMBER_SET = new Set<number>(
  SKY_CANONICAL_NOTE_NUMBERS,
);
const MAX_LEGACY_LAYERS = 16;
const COMPOSED_LATEST_VERSION = 5;
const RECORDED_LATEST_VERSION = 4;
const DEFAULT_INSTRUMENT = "Piano";
const NIGHTLY_ITEM_TYPES = new Set([
  "composed",
  "recorded",
  "vsrg",
  "midi",
  "folder",
  "theme",
]);

const ALL_SKY_INSTRUMENT_NAMES = new Set([
  "Piano",
  "GrandPiano",
  "Contrabass",
  "Cello",
  "Violin",
  "Guitar",
  "LightGuitar",
  "Harp",
  "Horn",
  "KrillHorn",
  "Trumpet",
  "Saxophone",
  "Pipa",
  "WinterPiano",
  "Xylophone",
  "Flute",
  "TransverseFlute",
  "Panflute",
  "Ocarina",
  "MantaOcarina",
  "Harmonica",
  "Aurora",
  "Kalimba",
  "ToyUkulele",
  "Drum",
  "FortuneDrum",
  "Cymbals",
  "Bells",
  "SmallBell",
  "DunDun",
  "HandPan",
  "TriumphHandPan",
  "SFX_SineSynth",
  "SFX_BassSynth",
  "SFX_ChimeSynth",
  "SFX_TR-909",
  "SFX_Dance",
  "SFX_BirdCall",
  "SFX_CrabCall",
  "SFX_FishCall",
  "SFX_SpiritMantaCall",
  "SFX_JellyCall",
  "SFX_MantaCall",
  "SFX_MothCall",
]);

const STANDARD_15_INSTRUMENTS = [
  "Piano",
  "GrandPiano",
  "WinterPiano",
  "Harp",
  "Guitar",
  "LightGuitar",
  "ToyUkulele",
  "Pipa",
  "Kalimba",
  "Xylophone",
  "Flute",
  "TransverseFlute",
  "Panflute",
  "Ocarina",
  "MantaOcarina",
  "Violin",
  "Harmonica",
  "Trumpet",
  "Horn",
  "Aurora",
  "Aurora_Short",
  "SFX_BirdCall",
  "SFX_CrabCall",
  "SFX_FishCall",
  "SFX_SpiritMantaCall",
  "SFX_JellyCall",
  "SFX_MantaCall",
  "SFX_MothCall",
] as const;

type InstrumentPitchModel = {
  legacyNotes: readonly number[];
  nominalNotes: readonly number[];
  registerShift: number;
  soundingNotes: readonly number[];
};

const STANDARD_15_MODEL: InstrumentPitchModel = {
  legacyNotes: SKY_CANONICAL_NOTE_NUMBERS,
  nominalNotes: SKY_CANONICAL_NOTE_NUMBERS,
  registerShift: 0,
  soundingNotes: SKY_CANONICAL_NOTE_NUMBERS,
};

const BELLS_NOTES = [60, 62, 67, 69, 72, 74, 79, 81] as const;
const HANDPAN_NOMINAL_NOTES = [62, 69, 72, 74, 77, 79, 81, 84] as const;
const HANDPAN_SOUNDING_NOTES = [50, 57, 60, 62, 65, 67, 69, 72] as const;
const KRILL_HORN_NOTES = [65, 67, 69, 71, 72, 74, 76, 77] as const;
const DRUM_NOTES = [60, 62, 64, 65, 67, 69, 71, 72] as const;
const SFX_DANCE_NOTES = [60, 62, 64, 65, 67, 69] as const;

const INSTRUMENT_PITCH_MODELS = new Map<string, InstrumentPitchModel>();
for (const name of STANDARD_15_INSTRUMENTS) {
  INSTRUMENT_PITCH_MODELS.set(name, STANDARD_15_MODEL);
}
INSTRUMENT_PITCH_MODELS.set("Contrabass", {
  legacyNotes: SKY_CANONICAL_NOTE_NUMBERS,
  nominalNotes: SKY_CANONICAL_NOTE_NUMBERS,
  registerShift: -36,
  soundingNotes: SKY_CANONICAL_NOTE_NUMBERS.map((note) => note - 36),
});
INSTRUMENT_PITCH_MODELS.set("Cello", {
  legacyNotes: SKY_CANONICAL_NOTE_NUMBERS,
  nominalNotes: SKY_CANONICAL_NOTE_NUMBERS,
  registerShift: -24,
  soundingNotes: SKY_CANONICAL_NOTE_NUMBERS.map((note) => note - 24),
});
INSTRUMENT_PITCH_MODELS.set("Saxophone", {
  legacyNotes: SKY_CANONICAL_NOTE_NUMBERS,
  nominalNotes: SKY_CANONICAL_NOTE_NUMBERS,
  registerShift: -12,
  soundingNotes: SKY_CANONICAL_NOTE_NUMBERS.map((note) => note - 12),
});
INSTRUMENT_PITCH_MODELS.set("Bells", {
  legacyNotes: BELLS_NOTES,
  nominalNotes: BELLS_NOTES,
  registerShift: 0,
  soundingNotes: BELLS_NOTES,
});
INSTRUMENT_PITCH_MODELS.set("SmallBell", {
  legacyNotes: SKY_CANONICAL_NOTE_NUMBERS,
  nominalNotes: BELLS_NOTES,
  registerShift: 0,
  soundingNotes: BELLS_NOTES,
});
INSTRUMENT_PITCH_MODELS.set("KrillHorn", {
  legacyNotes: SKY_CANONICAL_NOTE_NUMBERS,
  nominalNotes: KRILL_HORN_NOTES,
  registerShift: -12,
  soundingNotes: KRILL_HORN_NOTES.map((note) => note - 12),
});
for (const name of ["HandPan", "TriumphHandPan"]) {
  INSTRUMENT_PITCH_MODELS.set(name, {
    legacyNotes: HANDPAN_NOMINAL_NOTES,
    nominalNotes: HANDPAN_NOMINAL_NOTES,
    registerShift: -12,
    soundingNotes: HANDPAN_SOUNDING_NOTES,
  });
}
for (const name of [
  "Drum",
  "DunDun",
  "SFX_SineSynth",
  "SFX_BassSynth",
  "SFX_ChimeSynth",
  "SFX_TR-909",
]) {
  INSTRUMENT_PITCH_MODELS.set(name, {
    legacyNotes: DRUM_NOTES,
    nominalNotes: DRUM_NOTES,
    registerShift: 0,
    soundingNotes: DRUM_NOTES,
  });
}
INSTRUMENT_PITCH_MODELS.set("SFX_Dance", {
  legacyNotes: SFX_DANCE_NOTES,
  nominalNotes: SFX_DANCE_NOTES,
  registerShift: 0,
  soundingNotes: SFX_DANCE_NOTES,
});

type TrackInstrument = {
  muted: boolean;
  name: string;
  pitch: string;
};

export function isSkySheetSongCandidate(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  if (isLegacySkySheetSong(value)) {
    return false;
  }

  if ("tracks" in value || "columns" in value || "columnTempos" in value) {
    return true;
  }

  if (typeof value.type === "string" && NIGHTLY_ITEM_TYPES.has(value.type)) {
    return true;
  }

  if (
    isRecord(value.data) &&
    ("isComposedVersion" in value.data || "appName" in value.data)
  ) {
    return true;
  }

  return (
    "version" in value &&
    (Array.isArray(value.notes) || Array.isArray(value.songNotes))
  );
}

export function isLegacySkySheetSong(
  value: unknown,
): boolean {
  if (!isRecord(value)) {
    return false;
  }

  if (
    !Array.isArray(value.songNotes) ||
    "tracks" in value ||
    "columnTempos" in value
  ) {
    return false;
  }

  if (
    value.version !== undefined &&
    (typeof value.version !== "number" ||
      !Number.isInteger(value.version) ||
      value.version < 1)
  ) {
    return false;
  }

  const version = value.version === undefined ? 1 : value.version;
  let songType: string | undefined;

  if (typeof value.type === "string") {
    songType = value.type;
  } else if (isRecord(value.data)) {
    if (value.data.isComposedVersion === true) {
      songType = "composed";
    } else if (value.data.isComposedVersion === false) {
      songType = "recorded";
    }
  }

  if (songType === undefined && Array.isArray(value.columns)) {
    songType = "composed";
  } else if (songType === undefined && Array.isArray(value.notes)) {
    songType = "recorded";
  }

  if (songType === "composed") {
    return version <= 3;
  }

  if (songType === "recorded") {
    return version <= 2;
  }

  return value.version === undefined;
}

export function parseSkySheetSong(value: unknown, songIndex = 0): Song {
  if (!isRecord(value)) {
    throw new ScoreFileImportError("songNotObject", { songIndex });
  }

  const name = readSongName(value, songIndex);
  const songType = readSongType(value, name);
  const appName = isRecord(value.data) ? value.data.appName : undefined;

  if (appName !== undefined && appName !== "Sky") {
    throw new ScoreFileImportError("skysheetAppUnsupported", {
      appName: String(appName),
      songName: name,
    });
  }

  if (songType !== "composed" && songType !== "recorded") {
    throw new ScoreFileImportError("skysheetSongTypeUnsupported", {
      songIndex,
      songType,
    });
  }

  const version = readVersion(value, songType, name);
  const bpm = readBpm(value, songType, name);
  const pitch = readPitch(value, name);
  const pitchLevel = readPitchLevel(value, pitch, name);
  const bitsPerPage = readBitsPerPage(value, name);
  const rawNotes =
    songType === "composed"
      ? parseComposedSong(value, version, pitch, bpm, name)
      : parseRecordedSong(value, version, pitch, name);
  const songNotes = mergeNotesByTimeAndKey(rawNotes);
  const hasDuration = songNotes.some((note) => note.duration !== undefined);

  return {
    formatVersion: hasDuration ? 2 : 1,
    name,
    bpm,
    bitsPerPage,
    pitchLevel,
    isComposed: songType === "composed",
    songNotes,
  };
}

function parseComposedSong(
  value: Record<string, unknown>,
  version: number,
  pitch: string,
  bpm: number,
  songName: string,
): Note[] {
  if (version === 4 || version === 5) {
    return parseComposedTracks(value, version, pitch, bpm, songName);
  }

  return parseLegacyComposedColumns(value, version, pitch, bpm, songName);
}

function parseComposedTracks(
  value: Record<string, unknown>,
  version: number,
  pitch: string,
  bpm: number,
  songName: string,
): Note[] {
  const columnDurations = readColumnTempoChangers(value.columnTempos, songName);
  const columnStarts = buildComposedColumnStarts(columnDurations, bpm, songName);
  const tracks = readArrayField(value.tracks, "tracks", songName);
  validateTrackList(tracks, songName);
  const notes: Note[] = [];

  tracks.forEach((rawTrack, trackIndex) => {
    if (!isRecord(rawTrack)) {
      throw trackInvalid(songName, trackIndex);
    }

    const instrument = readTrackInstrument(
      rawTrack.instrument,
      songName,
      trackIndex,
    );
    const trackNotes = rawTrack.notes;

    if (!Array.isArray(trackNotes)) {
      throw trackInvalid(songName, trackIndex);
    }

    if (instrument.muted) {
      return;
    }

    trackNotes.forEach((rawNote, noteIndex) => {
      if (
        !Array.isArray(rawNote) ||
        (rawNote.length !== 2 && rawNote.length !== 3)
      ) {
        throw noteInvalid(songName, trackIndex, noteIndex);
      }

      const [rawColumn, rawId, rawSpan] = rawNote;

      if (
        typeof rawColumn !== "number" ||
        !Number.isInteger(rawColumn) ||
        rawColumn < 0 ||
        rawColumn >= columnDurations.length ||
        typeof rawId !== "number" ||
        !Number.isInteger(rawId)
      ) {
        throw noteInvalid(songName, trackIndex, noteIndex);
      }

      const span = rawSpan === undefined ? 1 : rawSpan;

      if (
        typeof span !== "number" ||
        !Number.isInteger(span) ||
        span < 1 ||
        rawColumn + span > columnDurations.length
      ) {
        throw noteInvalid(songName, trackIndex, noteIndex);
      }

      const noteNumber =
        version === 4
          ? nominalToAbsoluteNote(instrument, pitch, rawId, songName)
          : rawId;
      const keyIndex = getMappedSkyKeyIndex(
        instrument,
        pitch,
        noteNumber,
        songName,
        trackIndex,
        noteIndex,
      );

      const time = Math.round(columnStarts[rawColumn]);
      const duration =
        span > 1
          ? Math.round(columnStarts[rawColumn + span]) - time
          : undefined;

      notes.push(
        createMappedNote(
          songName,
          trackIndex,
          noteIndex,
          time,
          keyIndex,
          duration,
        ),
      );
    });
  });

  return notes;
}

function parseLegacyComposedColumns(
  value: Record<string, unknown>,
  version: number,
  pitch: string,
  bpm: number,
  songName: string,
): Note[] {
  const columns = readArrayField(value.columns, "columns", songName);
  if (columns.length > MAX_SKY_SHEET_COLUMNS) {
    throw tooManyColumns();
  }
  const instruments = readInstruments(value.instruments, songName);
  const notes: Note[] = [];
  const msPerBeat = 60000 / bpm;
  let exactTime = 100;
  let mappedNoteCount = 0;

  columns.forEach((rawColumn, columnIndex) => {
    if (!Array.isArray(rawColumn) || rawColumn.length !== 2) {
      throw fieldInvalid(songName, "columns");
    }

    const tempoChanger = readColumnTempoChanger(
      rawColumn[0],
      songName,
      columnIndex,
    );
    const rawColumnNotes = rawColumn[1];

    if (!Array.isArray(rawColumnNotes)) {
      throw fieldInvalid(songName, "columns");
    }

    const time = Math.round(exactTime);

    rawColumnNotes.forEach((rawNote, noteIndex) => {
      if (
        !Array.isArray(rawNote) ||
        rawNote.length !== 2 ||
        typeof rawNote[0] !== "number" ||
        !Number.isInteger(rawNote[0]) ||
        rawNote[0] < 0 ||
        typeof rawNote[1] !== "string"
      ) {
        throw layerInvalid(songName, columnIndex, noteIndex);
      }

      const layerMask = parseLayerMask(
        rawNote[1],
        version,
        songName,
        columnIndex,
        noteIndex,
      );

      if (layerMask === 0n) {
        return;
      }

      if (layerMask >= (1n << BigInt(MAX_LEGACY_LAYERS))) {
        throw layerInvalid(songName, columnIndex, noteIndex);
      }

      for (let trackIndex = 0; trackIndex < MAX_LEGACY_LAYERS; trackIndex++) {
        if ((layerMask & (1n << BigInt(trackIndex))) === 0n) {
          continue;
        }

        mappedNoteCount += 1;
        if (mappedNoteCount > MAX_SKY_SHEET_NOTES) {
          throw tooManyNotes();
        }

        const instrument = getLegacyTrackInstrument(
          instruments,
          trackIndex,
          songName,
        );
        if (instrument.muted) {
          continue;
        }

        const noteNumber = decodeLegacyNote(
          instrument,
          pitch,
          rawNote[0],
          songName,
          trackIndex,
          noteIndex,
        );
        const keyIndex = getMappedSkyKeyIndex(
          instrument,
          pitch,
          noteNumber,
          songName,
          trackIndex,
          noteIndex,
        );

        notes.push({
          key: `Key${keyIndex}`,
          time,
        });
      }
    });

    exactTime += msPerBeat * tempoChanger;
    ensureFiniteTime(exactTime, songName);
    ensureTimeWithinLimit(exactTime);
  });

  return notes;
}

function parseRecordedSong(
  value: Record<string, unknown>,
  version: number,
  pitch: string,
  songName: string,
): Note[] {
  if (version === 3 || version === 4) {
    return parseRecordedTracks(value, version, pitch, songName);
  }

  return parseLegacyRecordedNotes(value, version, pitch, songName);
}

function parseRecordedTracks(
  value: Record<string, unknown>,
  version: number,
  pitch: string,
  songName: string,
): Note[] {
  const tracks = readArrayField(value.tracks, "tracks", songName);
  validateTrackList(tracks, songName);
  const notes: Note[] = [];

  tracks.forEach((rawTrack, trackIndex) => {
    if (!isRecord(rawTrack)) {
      throw trackInvalid(songName, trackIndex);
    }

    const instrument = readTrackInstrument(
      rawTrack.instrument,
      songName,
      trackIndex,
    );
    const trackNotes = rawTrack.notes;

    if (!Array.isArray(trackNotes)) {
      throw trackInvalid(songName, trackIndex);
    }

    if (instrument.muted) {
      return;
    }

    trackNotes.forEach((rawNote, noteIndex) => {
      if (
        !Array.isArray(rawNote) ||
        (rawNote.length !== 2 && rawNote.length !== 3)
      ) {
        throw noteInvalid(songName, trackIndex, noteIndex);
      }

      const [rawId, rawTime, rawDuration] = rawNote;

      if (
        typeof rawId !== "number" ||
        !Number.isInteger(rawId) ||
        typeof rawTime !== "number" ||
        !Number.isFinite(rawTime) ||
        rawTime < 0
      ) {
        throw noteInvalid(songName, trackIndex, noteIndex);
      }

      let duration: number | undefined;

      if (rawDuration !== undefined) {
        if (
          typeof rawDuration !== "number" ||
          !Number.isFinite(rawDuration) ||
          rawDuration < 0
        ) {
          throw noteInvalid(songName, trackIndex, noteIndex);
        }

        if (rawDuration > MAX_EXPLICIT_NOTE_DURATION_MS) {
          throw durationUnsupported(songName, rawDuration);
        }

        if (rawDuration > 0) {
          duration = rawDuration;
        }
      }

      const noteNumber =
        version === 3
          ? nominalToAbsoluteNote(instrument, pitch, rawId, songName)
          : rawId;
      const keyIndex = getMappedSkyKeyIndex(
        instrument,
        pitch,
        noteNumber,
        songName,
        trackIndex,
        noteIndex,
      );

      notes.push(
        createMappedNote(
          songName,
          trackIndex,
          noteIndex,
          rawTime,
          keyIndex,
          duration,
        ),
      );
    });
  });

  return notes;
}

function parseLegacyRecordedNotes(
  value: Record<string, unknown>,
  version: number,
  pitch: string,
  songName: string,
): Note[] {
  const rawNotes = readArrayField(value.notes, "notes", songName);
  if (rawNotes.length > MAX_SKY_SHEET_NOTES) {
    throw tooManyNotes();
  }
  const instruments = readInstruments(value.instruments, songName);
  const notes: Note[] = [];
  let mappedNoteCount = 0;

  rawNotes.forEach((rawNote, noteIndex) => {
    const minimumLength = version === 2 ? 3 : 2;

    if (
      !Array.isArray(rawNote) ||
      rawNote.length < minimumLength ||
      rawNote.length > 3 ||
      typeof rawNote[0] !== "number" ||
      !Number.isInteger(rawNote[0]) ||
      rawNote[0] < 0 ||
      typeof rawNote[1] !== "number" ||
      !Number.isFinite(rawNote[1]) ||
      rawNote[1] < 0
    ) {
      throw noteInvalid(songName, 0, noteIndex);
    }

    ensureTimeWithinLimit(rawNote[1]);

    const rawLayer =
      version === 1
        ? rawNote[2] === undefined || rawNote[2] === null || rawNote[2] === 0
          ? "1"
          : String(rawNote[2])
        : rawNote[2];

    if (typeof rawLayer !== "string") {
      throw layerInvalid(songName, noteIndex, noteIndex);
    }

    const layerMask = parseHexMask(rawLayer, songName, noteIndex, noteIndex);

    if (layerMask === 0n) {
      return;
    }

    if (layerMask >= (1n << BigInt(MAX_LEGACY_LAYERS))) {
      throw layerInvalid(songName, noteIndex, noteIndex);
    }

    for (let trackIndex = 0; trackIndex < MAX_LEGACY_LAYERS; trackIndex++) {
      if ((layerMask & (1n << BigInt(trackIndex))) === 0n) {
        continue;
      }

      mappedNoteCount += 1;
      if (mappedNoteCount > MAX_SKY_SHEET_NOTES) {
        throw tooManyNotes();
      }

      const instrument = getLegacyTrackInstrument(
        instruments,
        trackIndex,
        songName,
      );
      if (instrument.muted) {
        continue;
      }

      const noteNumber = decodeLegacyNote(
        instrument,
        pitch,
        rawNote[0],
        songName,
        trackIndex,
        noteIndex,
      );
      const keyIndex = getMappedSkyKeyIndex(
        instrument,
        pitch,
        noteNumber,
        songName,
        trackIndex,
        noteIndex,
      );

      notes.push({
        key: `Key${keyIndex}`,
        time: rawNote[1],
      });
    }
  });

  return notes;
}

function readSongName(
  value: Record<string, unknown>,
  songIndex: number,
): string {
  if (typeof value.name !== "string" || value.name.trim().length === 0) {
    throw new ScoreFileImportError("songFieldInvalid", {
      expectedType: "string",
      fieldName: "name",
      songIndex,
    });
  }

  return value.name;
}

function readSongType(
  value: Record<string, unknown>,
  songName: string,
): string {
  if (value.type !== undefined && value.type !== null) {
    if (typeof value.type !== "string") {
      throw fieldInvalid(songName, "type");
    }

    return value.type;
  }

  if (isRecord(value.data)) {
    if (value.data.isComposedVersion === true) {
      return "composed";
    }

    if (value.data.isComposedVersion === false) {
      return "recorded";
    }
  }

  if (Array.isArray(value.columns) || Array.isArray(value.columnTempos)) {
    return "composed";
  }

  if (Array.isArray(value.notes)) {
    return "recorded";
  }

  if (Array.isArray(value.tracks)) {
    if (value.version === 3 || value.version === 4) {
      return "recorded";
    }

    if (value.version === 5) {
      return "composed";
    }
  }

  return "unknown";
}

function readVersion(
  value: Record<string, unknown>,
  songType: "composed" | "recorded",
  songName: string,
): number {
  const rawVersion = value.version === undefined ? 1 : value.version;

  if (
    typeof rawVersion !== "number" ||
    !Number.isInteger(rawVersion) ||
    rawVersion < 1
  ) {
    throw fieldInvalid(songName, "version");
  }

  const latestVersion =
    songType === "composed"
      ? COMPOSED_LATEST_VERSION
      : RECORDED_LATEST_VERSION;

  if (rawVersion > latestVersion) {
    throw new ScoreFileImportError("skysheetVersionUnsupported", {
      latestVersion,
      songName,
      songType,
      version: rawVersion,
    });
  }

  return rawVersion;
}

function readBpm(
  value: Record<string, unknown>,
  songType: "composed" | "recorded",
  songName: string,
): number {
  const rawBpm = value.bpm;

  if (rawBpm === undefined || rawBpm === null) {
    if (songType === "recorded") {
      return 220;
    }

    throw fieldInvalid(songName, "bpm");
  }

  if (
    typeof rawBpm !== "number" ||
    !Number.isFinite(rawBpm)
  ) {
    throw fieldInvalid(songName, "bpm");
  }

  if (rawBpm < MIN_SKY_SHEET_BPM || rawBpm > MAX_SKY_SHEET_BPM) {
    throw new ScoreFileImportError("skysheetBpmOutOfRange", {
      bpm: rawBpm,
      maxBpm: MAX_SKY_SHEET_BPM,
      minBpm: MIN_SKY_SHEET_BPM,
    });
  }

  return rawBpm;
}

function readPitch(value: Record<string, unknown>, songName: string): string {
  const rawPitch = value.pitch;

  if (rawPitch === undefined || rawPitch === null || rawPitch === "") {
    return "C";
  }

  if (
    typeof rawPitch !== "string" ||
    !(SKY_PITCHES as readonly string[]).includes(rawPitch)
  ) {
    throw fieldInvalid(songName, "pitch");
  }

  return rawPitch;
}

function readPitchLevel(
  value: Record<string, unknown>,
  pitch: string,
  songName: string,
): number {
  if (value.pitchLevel === undefined || value.pitchLevel === null) {
    return SKY_PITCHES.indexOf(pitch as (typeof SKY_PITCHES)[number]);
  }

  if (
    typeof value.pitchLevel !== "number" ||
    !Number.isFinite(value.pitchLevel)
  ) {
    throw fieldInvalid(songName, "pitchLevel");
  }

  return value.pitchLevel;
}

function readBitsPerPage(
  value: Record<string, unknown>,
  songName: string,
): number {
  if (value.bitsPerPage === undefined || value.bitsPerPage === null) {
    return 16;
  }

  if (
    typeof value.bitsPerPage !== "number" ||
    !Number.isFinite(value.bitsPerPage)
  ) {
    throw fieldInvalid(songName, "bitsPerPage");
  }

  return value.bitsPerPage;
}

function readArrayField(
  value: unknown,
  fieldName: string,
  songName: string,
): unknown[] {
  if (!Array.isArray(value)) {
    throw fieldInvalid(songName, fieldName);
  }

  return value;
}

function readInstruments(
  value: unknown,
  songName: string,
): unknown[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw fieldInvalid(songName, "instruments");
  }

  if (value.length > MAX_SKY_SHEET_TRACKS) {
    throw tooManyTracks();
  }

  return value;
}

function readColumnTempoChangers(
  value: unknown,
  songName: string,
): number[] {
  const rawTempos = readArrayField(value, "columnTempos", songName);

  if (rawTempos.length > MAX_SKY_SHEET_COLUMNS) {
    throw tooManyColumns();
  }

  return rawTempos.map((rawTempo, columnIndex) =>
    readColumnTempoChanger(rawTempo, songName, columnIndex),
  );
}

function readColumnTempoChanger(
  value: unknown,
  songName: string,
  columnIndex: number,
): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    COLUMN_TEMPO_CHANGERS[value] === undefined
  ) {
    throw new ScoreFileImportError("skysheetColumnTempoInvalid", {
      columnIndex,
      songName,
    });
  }

  return COLUMN_TEMPO_CHANGERS[value];
}

function buildComposedColumnStarts(
  columnDurations: number[],
  bpm: number,
  songName: string,
): number[] {
  const msPerBeat = 60000 / bpm;
  const starts: number[] = [100];
  let exactTime = 100;

  for (const changer of columnDurations) {
    exactTime += msPerBeat * changer;
    ensureFiniteTime(exactTime, songName);
    ensureTimeWithinLimit(exactTime);
    starts.push(exactTime);
  }

  return starts;
}

function readTrackInstrument(
  value: unknown,
  songName: string,
  trackIndex: number,
): TrackInstrument {
  if (value === undefined || value === null) {
    return { muted: false, name: DEFAULT_INSTRUMENT, pitch: "" };
  }

  if (typeof value === "string") {
    return {
      muted: false,
      name: value.length > 0 ? value : DEFAULT_INSTRUMENT,
      pitch: "",
    };
  }

  if (!isRecord(value)) {
    throw trackInvalid(songName, trackIndex);
  }

  if (value.name !== undefined && typeof value.name !== "string") {
    throw trackInvalid(songName, trackIndex);
  }

  if (value.muted !== undefined && typeof value.muted !== "boolean") {
    throw trackInvalid(songName, trackIndex);
  }

  if (
    value.pitch !== undefined &&
    value.pitch !== null &&
    (typeof value.pitch !== "string" ||
      (value.pitch !== "" &&
        !(SKY_PITCHES as readonly string[]).includes(value.pitch)))
  ) {
    throw fieldInvalid(songName, "pitch");
  }

  return {
    muted: value.muted === true,
    name:
      typeof value.name === "string" && value.name.length > 0
        ? value.name
        : DEFAULT_INSTRUMENT,
    pitch: typeof value.pitch === "string" ? value.pitch : "",
  };
}

function getLegacyTrackInstrument(
  instruments: unknown[],
  trackIndex: number,
  songName: string,
): TrackInstrument {
  if (trackIndex >= instruments.length) {
    return { muted: false, name: DEFAULT_INSTRUMENT, pitch: "" };
  }

  return readTrackInstrument(instruments[trackIndex], songName, trackIndex);
}

function getInstrumentPitchModel(
  instrumentName: string,
  songName: string,
): InstrumentPitchModel {
  const model = INSTRUMENT_PITCH_MODELS.get(instrumentName);

  if (model) {
    return model;
  }

  if (ALL_SKY_INSTRUMENT_NAMES.has(instrumentName)) {
    throw new ScoreFileImportError("skysheetInstrumentUnsupported", {
      instrumentName,
      songName,
    });
  }

  // Nightly falls back to the default instrument for unknown names.
  return STANDARD_15_MODEL;
}

function nominalToAbsoluteNote(
  instrument: TrackInstrument,
  songPitch: string,
  nominal: number,
  songName: string,
): number {
  const pitch = instrument.pitch || songPitch;
  const basepointOffset = SKY_PITCHES.indexOf(
    pitch as (typeof SKY_PITCHES)[number],
  );
  const model = getInstrumentPitchModel(instrument.name, songName);
  const buttonIndex = model.nominalNotes.indexOf(nominal);

  if (buttonIndex !== -1) {
    return (model.soundingNotes[buttonIndex] ?? nominal) + basepointOffset;
  }

  if (SKY_CANONICAL_NOTE_NUMBER_SET.has(nominal)) {
    return nominal + model.registerShift + basepointOffset;
  }

  return nominal + basepointOffset;
}

function decodeLegacyNote(
  instrument: TrackInstrument,
  songPitch: string,
  index: number,
  songName: string,
  trackIndex: number,
  noteIndex: number,
): number {
  const model = getInstrumentPitchModel(instrument.name, songName);
  const nominal = model.legacyNotes[index];

  if (nominal === undefined) {
    throw noteUnmappable(
      songName,
      trackIndex,
      noteIndex,
      `legacy index ${index}`,
    );
  }

  return nominalToAbsoluteNote(instrument, songPitch, nominal, songName);
}

function getCanonicalKeyIndex(noteNumber: number): number {
  return SKY_CANONICAL_NOTE_NUMBERS.indexOf(
    noteNumber as (typeof SKY_CANONICAL_NOTE_NUMBERS)[number],
  );
}

function getMappedSkyKeyIndex(
  instrument: TrackInstrument,
  songPitch: string,
  noteNumber: number,
  songName: string,
  trackIndex: number,
  noteIndex: number,
): number {
  const model = getInstrumentPitchModel(instrument.name, songName);
  const trackLocalPitch =
    noteNumber - getBasepointOffset(instrument.pitch || songPitch);

  if (!model.soundingNotes.includes(trackLocalPitch)) {
    throw noteUnmappable(
      songName,
      trackIndex,
      noteIndex,
      String(noteNumber),
    );
  }

  const layoutPitch = noteNumber - getBasepointOffset(songPitch);
  const keyIndex = getCanonicalKeyIndex(layoutPitch);

  if (keyIndex === -1) {
    throw noteUnmappable(
      songName,
      trackIndex,
      noteIndex,
      String(noteNumber),
    );
  }

  return keyIndex;
}

function getBasepointOffset(pitch: string): number {
  return SKY_PITCHES.indexOf(pitch as (typeof SKY_PITCHES)[number]);
}

function parseLayerMask(
  rawLayer: string,
  version: number,
  songName: string,
  columnIndex: number,
  noteIndex: number,
): bigint {
  if (version === 1) {
    const binaryLayer = [...rawLayer].reverse().join("");

    if (!/^[01]+$/.test(binaryLayer)) {
      throw layerInvalid(songName, columnIndex, noteIndex);
    }

    return BigInt(`0b${binaryLayer}`);
  }

  return parseHexMask(rawLayer, songName, columnIndex, noteIndex);
}

function parseHexMask(
  rawLayer: string,
  songName: string,
  columnIndex: number,
  noteIndex: number,
): bigint {
  if (!/^[0-9a-f]+$/i.test(rawLayer)) {
    throw layerInvalid(songName, columnIndex, noteIndex);
  }

  return BigInt(`0x${rawLayer}`);
}

function createMappedNote(
  songName: string,
  trackIndex: number,
  noteIndex: number,
  time: number,
  keyIndex: number,
  duration: number | undefined,
): Note {
  if (!Number.isFinite(time) || time < 0) {
    throw noteInvalid(songName, trackIndex, noteIndex);
  }

  if (duration !== undefined) {
    if (!Number.isFinite(duration) || duration < 0) {
      throw noteInvalid(songName, trackIndex, noteIndex);
    }

    if (duration > MAX_EXPLICIT_NOTE_DURATION_MS) {
      throw durationUnsupported(songName, duration);
    }
  }

  ensureTimeWithinLimit(time + (duration ?? 0));

  return duration === undefined || duration === 0
    ? { key: `Key${keyIndex}`, time }
    : { key: `Key${keyIndex}`, time, duration };
}

function mergeNotesByTimeAndKey(notes: Note[]): Note[] {
  const merged = new Map<string, Note>();

  for (const note of notes) {
    const mergeKey = `${note.time}\u0000${note.key}`;
    const existing = merged.get(mergeKey);

    if (!existing) {
      merged.set(mergeKey, { ...note });
      continue;
    }

    if (
      note.duration !== undefined &&
      (existing.duration === undefined || note.duration > existing.duration)
    ) {
      existing.duration = note.duration;
    }
  }

  return [...merged.values()].sort(
    (left, right) =>
      left.time - right.time ||
      getCanonicalKeyIndexFromKey(left.key) -
        getCanonicalKeyIndexFromKey(right.key),
  );
}

function getCanonicalKeyIndexFromKey(key: string): number {
  return Number(key.slice("Key".length));
}

function ensureFiniteTime(value: number, songName: string) {
  if (!Number.isFinite(value)) {
    throw fieldInvalid(songName, "bpm");
  }
}

function ensureTimeWithinLimit(timeMs: number) {
  if (!Number.isFinite(timeMs) || timeMs > MAX_SKY_SHEET_TIME_MS) {
    throw new ScoreFileImportError("skysheetTimeOutOfRange", {
      maxTimeMs: MAX_SKY_SHEET_TIME_MS,
      timeMs: Math.round(timeMs),
    });
  }
}

function validateTrackList(tracks: unknown[], songName: string) {
  if (tracks.length > MAX_SKY_SHEET_TRACKS) {
    throw tooManyTracks();
  }

  let totalNotes = 0;

  tracks.forEach((rawTrack, trackIndex) => {
    if (!isRecord(rawTrack) || !Array.isArray(rawTrack.notes)) {
      throw trackInvalid(songName, trackIndex);
    }

    totalNotes += rawTrack.notes.length;

    if (totalNotes > MAX_SKY_SHEET_NOTES) {
      throw tooManyNotes();
    }
  });
}

function tooManyTracks() {
  return new ScoreFileImportError("skysheetTooManyTracks", {
    maxTracks: MAX_SKY_SHEET_TRACKS,
  });
}

function tooManyNotes() {
  return new ScoreFileImportError("skysheetTooManyNotes", {
    maxNotes: MAX_SKY_SHEET_NOTES,
  });
}

function tooManyColumns() {
  return new ScoreFileImportError("skysheetTooManyColumns", {
    maxColumns: MAX_SKY_SHEET_COLUMNS,
  });
}

function trackInvalid(songName: string, trackIndex: number) {
  return new ScoreFileImportError("skysheetTrackInvalid", {
    songName,
    trackIndex,
  });
}

function noteInvalid(
  songName: string,
  trackIndex: number,
  noteIndex: number,
) {
  return new ScoreFileImportError("skysheetNoteInvalid", {
    noteIndex,
    songName,
    trackIndex,
  });
}

function layerInvalid(
  songName: string,
  columnIndex: number,
  noteIndex: number,
) {
  return new ScoreFileImportError("skysheetLayerInvalid", {
    columnIndex,
    noteIndex,
    songName,
  });
}

function noteUnmappable(
  songName: string,
  trackIndex: number,
  noteIndex: number,
  pitch: string,
) {
  return new ScoreFileImportError("skysheetNoteUnmappable", {
    noteIndex,
    pitch,
    songName,
    trackIndex,
  });
}

function durationUnsupported(songName: string, durationMs: number) {
  return new ScoreFileImportError("skysheetNoteDurationUnsupported", {
    durationMs: Math.round(durationMs),
    songName,
  });
}

function fieldInvalid(songName: string, fieldName: string) {
  return new ScoreFileImportError("skysheetFieldInvalid", {
    fieldName,
    songName,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
