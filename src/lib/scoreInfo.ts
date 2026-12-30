import type {
  LibrarySong,
  ScoreInfoDetails,
  ScoreSourceFormat,
} from "../types/library";
import { normalizeScoreSourceMetadata } from "./scoreSourceMetadata";

export function getStoredLocalScoreInfo(
  librarySong: LibrarySong,
): ScoreInfoDetails | null {
  if (librarySong.source !== "local-import") {
    return null;
  }

  return {
    ...normalizeScoreSourceMetadata(librarySong.metadata),
    ...(librarySong.metadata.longNoteCount === undefined
      ? {}
      : { longNoteCount: librarySong.metadata.longNoteCount }),
  };
}

export function formatScoreInfoDuration(durationMs: number | undefined) {
  if (
    typeof durationMs !== "number" ||
    !Number.isFinite(durationMs) ||
    durationMs < 0
  ) {
    return null;
  }

  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

export function formatScoreInfoBpm(bpm: number | undefined) {
  return typeof bpm === "number" && Number.isFinite(bpm) ? String(bpm) : null;
}

export function formatCurrentScoreFormat(formatVersion: 1 | 2 | undefined) {
  return formatVersion === undefined ? null : `V${formatVersion}`;
}

export function formatScoreInfoSource(
  details: ScoreInfoDetails | null,
  labels: {
    formats: Record<ScoreSourceFormat, string>;
    unknown: string;
    versionUnknown: string;
  },
) {
  if (details?.sourceFormat === undefined) {
    return labels.unknown;
  }

  const formatLabel = labels.formats[details.sourceFormat];
  const versionLabel =
    details.sourceVersion === undefined
      ? labels.versionUnknown
      : `v${details.sourceVersion}`;

  return `${formatLabel} · ${versionLabel}`;
}
