import type {
  LibrarySongId,
  LibrarySongPlayCounts,
} from "../types/library";

export function sanitizePlayCounts(rawValue: unknown): LibrarySongPlayCounts {
  if (!isRecord(rawValue)) {
    return {};
  }

  const entries = Object.entries(rawValue).filter(
    (entry): entry is [string, number] =>
      isValidCountSongId(entry[0]) &&
      typeof entry[1] === "number" &&
      Number.isSafeInteger(entry[1]) &&
      entry[1] > 0,
  );

  return Object.fromEntries(entries);
}

export function getPlayCount(
  playCounts: LibrarySongPlayCounts,
  songId: LibrarySongId,
) {
  const count = playCounts[songId];
  return typeof count === "number" && Number.isSafeInteger(count) && count > 0
    ? count
    : 0;
}

export function incrementPlayCount(
  playCounts: LibrarySongPlayCounts,
  songId: LibrarySongId,
): LibrarySongPlayCounts {
  if (!isValidCountSongId(songId)) {
    return playCounts;
  }

  const currentCount = getPlayCount(playCounts, songId);
  const nextCount = Math.min(Number.MAX_SAFE_INTEGER, currentCount + 1);

  if (nextCount === currentCount) {
    return playCounts;
  }

  return {
    ...playCounts,
    [songId]: nextCount,
  };
}

export function reportNaturalPlaybackCompletion({
  completedSessionIds,
  eligible = true,
  onCompleted,
  sessionId,
  songId,
}: {
  completedSessionIds: Set<number>;
  eligible?: boolean;
  onCompleted?: (songId: LibrarySongId) => void;
  sessionId: number;
  songId: LibrarySongId | null;
}) {
  if (completedSessionIds.has(sessionId)) {
    return false;
  }

  completedSessionIds.add(sessionId);
  if (eligible && songId !== null) {
    onCompleted?.(songId);
  }
  return true;
}

export function resolvePlaybackCompletionEligibility({
  completionEligible,
  initialGroupIndex,
  initialSeekMs,
}: {
  completionEligible?: boolean;
  initialGroupIndex?: number;
  initialSeekMs?: number;
}) {
  if (completionEligible !== undefined) {
    return completionEligible;
  }

  // A fresh session with no initial cursor starts at the first group at time 0.
  // Handoffs pass their inherited qualification explicitly.
  return initialGroupIndex === undefined && initialSeekMs === undefined;
}

export function removePlayCounts(
  playCounts: LibrarySongPlayCounts,
  songIds: readonly LibrarySongId[],
): LibrarySongPlayCounts {
  const removedIds = new Set(songIds);
  if (!songIds.some((songId) => songId in playCounts)) {
    return playCounts;
  }

  return Object.fromEntries(
    Object.entries(playCounts).filter(([songId]) => !removedIds.has(songId)),
  );
}

function isValidCountSongId(songId: string) {
  return songId.length > 0 && songId.length <= 512;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
