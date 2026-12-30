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
