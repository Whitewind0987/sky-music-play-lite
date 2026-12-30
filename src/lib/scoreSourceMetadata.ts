import type {
  ScoreSourceFormat,
  ScoreSourceMetadata,
  ScoreSourceVariant,
} from "../types/library";
import type { Note } from "../types/score";
import { isSkySheetSongCandidate } from "./skySheetImport";
import { isValidExplicitDuration } from "./scoreTiming";

export const scoreSourceFormats: readonly ScoreSourceFormat[] = [
  "skystudio",
  "scores-v2",
  "encrypted",
  "skysheet",
];
export const scoreSourceVariants: readonly ScoreSourceVariant[] = [
  "composed",
  "recorded",
];

export function extractScoreSourceMetadata(rawValue: unknown): ScoreSourceMetadata {
  if (!isRecord(rawValue)) {
    return {};
  }

  const author =
    readMetadataText(rawValue.author) ?? readMetadataText(rawValue.composer);
  const arranger =
    readMetadataText(rawValue.arrangedBy) ??
    readMetadataText(rawValue.arranger) ??
    readMetadataText(rawValue.transcribedBy);
  const sourceBpm = readOriginalBpm(rawValue.bpm);
  const commonMetadata = {
    ...(arranger === undefined ? {} : { arranger }),
    ...(author === undefined ? {} : { author }),
    ...(sourceBpm === undefined ? {} : { sourceBpm }),
  };

  if (isEncryptedSong(rawValue)) {
    return normalizeScoreSourceMetadata({
      ...commonMetadata,
      sourceFormat: "encrypted",
    });
  }

  if (rawValue.formatVersion === 1 || rawValue.formatVersion === 2) {
    return normalizeScoreSourceMetadata({
      ...commonMetadata,
      sourceFormat: "scores-v2",
      sourceVersion: rawValue.formatVersion,
    });
  }

  if (hasSkySheetSourceMarkers(rawValue)) {
    const sourceVersion = readSkySheetVersion(rawValue);
    const sourceVariant = readSkySheetVariant(rawValue);

    return normalizeScoreSourceMetadata({
      ...commonMetadata,
      sourceFormat: "skysheet",
      ...(sourceVariant === undefined ? {} : { sourceVariant }),
      sourceVersion,
    });
  }

  if (Array.isArray(rawValue.songNotes)) {
    return normalizeScoreSourceMetadata({
      ...commonMetadata,
      sourceFormat: "skystudio",
    });
  }

  return normalizeScoreSourceMetadata({
    ...commonMetadata,
  });
}

function hasSkySheetSourceMarkers(value: Record<string, unknown>) {
  if (isSkySheetSongCandidate(value)) {
    return true;
  }

  if (typeof value.type === "string" && value.type.length > 0) {
    return true;
  }

  if (
    typeof value.version === "number" &&
    (Array.isArray(value.songNotes) ||
      Array.isArray(value.notes) ||
      Array.isArray(value.columns) ||
      Array.isArray(value.tracks))
  ) {
    return true;
  }

  if (
    Array.isArray(value.columns) ||
    Array.isArray(value.columnTempos) ||
    "tracks" in value ||
    Array.isArray(value.notes)
  ) {
    return true;
  }

  return (
    isRecord(value.data) &&
    ("isComposedVersion" in value.data || "appName" in value.data)
  );
}

export function normalizeScoreSourceMetadata(rawValue: unknown): ScoreSourceMetadata {
  if (!isRecord(rawValue)) {
    return {};
  }

  const author = readMetadataText(rawValue.author);
  const arranger = readMetadataText(rawValue.arranger);
  const sourceFormat = scoreSourceFormats.includes(
    rawValue.sourceFormat as ScoreSourceFormat,
  )
    ? (rawValue.sourceFormat as ScoreSourceFormat)
    : undefined;
  const sourceVersion =
    sourceFormat !== undefined &&
    typeof rawValue.sourceVersion === "number" &&
    Number.isInteger(rawValue.sourceVersion) &&
    rawValue.sourceVersion >= 1
      ? rawValue.sourceVersion
      : undefined;
  const sourceBpm =
    typeof rawValue.sourceBpm === "number" &&
    Number.isFinite(rawValue.sourceBpm)
      ? rawValue.sourceBpm
      : undefined;
  const sourceVariant =
    sourceFormat === "skysheet" &&
    scoreSourceVariants.includes(rawValue.sourceVariant as ScoreSourceVariant)
      ? (rawValue.sourceVariant as ScoreSourceVariant)
      : undefined;

  return {
    ...(arranger === undefined ? {} : { arranger }),
    ...(author === undefined ? {} : { author }),
    ...(sourceFormat === undefined ? {} : { sourceFormat }),
    ...(sourceBpm === undefined ? {} : { sourceBpm }),
    ...(sourceVariant === undefined ? {} : { sourceVariant }),
    ...(sourceVersion === undefined ? {} : { sourceVersion }),
  };
}

export function countLongNotes(notes: readonly Note[]) {
  return notes.filter((note) => isValidExplicitDuration(note.duration)).length;
}

function isEncryptedSong(value: Record<string, unknown>) {
  if (value.isEncrypted === true) {
    return true;
  }

  return (
    Array.isArray(value.songNotes) &&
    value.songNotes.length > 0 &&
    value.songNotes.every((note) => typeof note === "number")
  );
}

function readSkySheetVersion(value: Record<string, unknown>) {
  return typeof value.version === "number" &&
    Number.isInteger(value.version) &&
    value.version >= 1
    ? value.version
    : 1;
}

function readOriginalBpm(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmedValue = value.trim();
    const parsedValue = Number(trimmedValue);
    if (trimmedValue.length > 0 && Number.isFinite(parsedValue)) {
      return parsedValue;
    }
  }

  return undefined;
}

function readSkySheetVariant(
  value: Record<string, unknown>,
): ScoreSourceVariant | undefined {
  if (value.type === "composed" || value.type === "recorded") {
    return value.type;
  }

  if (isRecord(value.data) && typeof value.data.isComposedVersion === "boolean") {
    return value.data.isComposedVersion ? "composed" : "recorded";
  }

  if (value.version === 3 || value.version === 4) {
    return "recorded";
  }

  if (value.version === 5) {
    return "composed";
  }

  if (Array.isArray(value.columns) || Array.isArray(value.columnTempos)) {
    return "composed";
  }

  if (Array.isArray(value.notes)) {
    return "recorded";
  }

  return undefined;
}

function readMetadataText(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
