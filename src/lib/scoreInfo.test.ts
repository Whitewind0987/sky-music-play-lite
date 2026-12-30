import { describe, expect, it } from "vitest";
import { createLocalSongMetadata } from "./libraryCollections";
import {
  formatScoreInfoDuration,
  formatScoreInfoSource,
  getStoredLocalScoreInfo,
} from "./scoreInfo";

const labels = {
  formats: {
    skystudio: "SkyStudio",
    "scores-v2": "scores-v2",
    encrypted: "Encrypted score",
    skysheet: "SkySheet",
  },
  unknown: "Unknown",
  versionUnknown: "Version unknown",
};

describe("score information formatting", () => {
  it("uses unknown for missing source information and explicit labels otherwise", () => {
    expect(formatScoreInfoSource(null, labels)).toBe("Unknown");
    expect(
      formatScoreInfoSource(
        { sourceFormat: "skysheet", sourceVersion: 5 },
        labels,
      ),
    ).toBe("SkySheet · v5");
    expect(
      formatScoreInfoSource({ sourceFormat: "skystudio" }, labels),
    ).toBe("SkyStudio · Version unknown");
  });

  it("formats only valid raw durations", () => {
    expect(formatScoreInfoDuration(0)).toBe("0:00");
    expect(formatScoreInfoDuration(61000)).toBe("1:01");
    expect(formatScoreInfoDuration(undefined)).toBeNull();
    expect(formatScoreInfoDuration(-1)).toBeNull();
  });

  it("reads persisted local metadata without inventing missing fields", () => {
    const metadata = createLocalSongMetadata(
      {
        name: "Old song",
        bpm: 120,
        bitsPerPage: 16,
        pitchLevel: 0,
        isComposed: false,
        songNotes: [{ time: 0, key: "Key0", duration: 500 }],
      },
      {
        author: "Author",
        sourceFormat: "scores-v2",
        sourceVersion: 2,
      },
    );

    expect(
      getStoredLocalScoreInfo({
        id: "local-1",
        importedAt: 1,
        metadata,
        source: "local-import",
      }),
    ).toEqual({
      author: "Author",
      longNoteCount: 1,
      sourceFormat: "scores-v2",
      sourceVersion: 2,
    });
    expect(getStoredLocalScoreInfo({
      id: "builtin:a",
      importedAt: 0,
      song: {
        name: "Built-in",
        bpm: 120,
        bitsPerPage: 16,
        pitchLevel: 0,
        isComposed: false,
        songNotes: [],
      },
      source: "built-in",
    })).toBeNull();
  });
});
