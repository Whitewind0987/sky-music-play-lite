import type { ScoreInfoDetails } from "../types/library";
import type { Song } from "../types/score";
import { findBuiltInScoreIndexEntry } from "./builtinScoreIndex";
import {
  parseScoreFileSongAtIndexWithMetadata,
  ScoreFileImportError,
} from "./scoreFileImport";
import { countLongNotes } from "./scoreSourceMetadata";

type BuiltInScoreRecord = {
  info: ScoreInfoDetails;
  song: Song;
};

const builtInScoreCache = new Map<string, Promise<BuiltInScoreRecord | null>>();

export async function loadBuiltInScoreById(scoreId: string): Promise<Song | null> {
  const record = await loadBuiltInScoreRecord(scoreId);
  return record?.song ?? null;
}

export async function loadBuiltInScoreInfoById(
  scoreId: string,
): Promise<ScoreInfoDetails | null> {
  const record = await loadBuiltInScoreRecord(scoreId);
  return record?.info ?? null;
}

function loadBuiltInScoreRecord(scoreId: string) {
  const cachedScore = builtInScoreCache.get(scoreId);

  if (cachedScore) {
    return cachedScore;
  }

  const loadingScore = loadBuiltInScore(scoreId);

  builtInScoreCache.set(scoreId, loadingScore);

  // Cache successful loads, but let transient fetch or parse failures retry.
  void loadingScore.then(
    (record) => {
      if (record === null && builtInScoreCache.get(scoreId) === loadingScore) {
        builtInScoreCache.delete(scoreId);
      }
    },
    () => {
      if (builtInScoreCache.get(scoreId) === loadingScore) {
        builtInScoreCache.delete(scoreId);
      }
    },
  );

  return loadingScore;
}

async function loadBuiltInScore(
  scoreId: string,
): Promise<BuiltInScoreRecord | null> {
  const entry = await findBuiltInScoreIndexEntry(scoreId);

  if (entry === null) {
    console.warn("[built-in-scores] score id missing from index", { scoreId });
    return null;
  }

  try {
    const response = await fetch(`/builtin-scores/scores/${entry.fileName}`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const raw = await response.text();
    const parsed = parseScoreFileSongAtIndexWithMetadata(raw, entry.songIndex);

    if (parsed === null) {
      console.warn("[built-in-scores] lazy load song index missing", {
        fileName: entry.fileName,
        id: entry.id,
        songIndex: entry.songIndex,
        title: entry.title,
      });
      return null;
    }

    return {
      info: {
        ...parsed.sourceMetadata,
        longNoteCount: countLongNotes(parsed.song.songNotes),
      },
      song: parsed.song,
    };
  } catch (error) {
    if (error instanceof ScoreFileImportError) {
      console.warn("[built-in-scores] lazy load skipped", {
        code: error.code,
        details: error.details,
        fileName: entry.fileName,
        id: entry.id,
        songIndex: entry.songIndex,
        title: entry.title,
      });
    } else {
      console.warn("[built-in-scores] lazy load failed", {
        error,
        fileName: entry.fileName,
        id: entry.id,
        songIndex: entry.songIndex,
        title: entry.title,
      });
    }

    return null;
  }
}
