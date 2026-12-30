import { describe, expect, it } from "vitest";
import { createLocalSongMetadata } from "./libraryCollections";
import {
  formatCurrentScoreFormat,
  formatScoreInfoBpm,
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

  it("formats source BPM and current score format without defaulting unknown values", () => {
    expect(formatScoreInfoBpm(96)).toBe("96");
    expect(formatScoreInfoBpm(undefined)).toBeNull();
    expect(formatScoreInfoBpm(Number.NaN)).toBeNull();
    expect(formatCurrentScoreFormat(1)).toBe("V1");
    expect(formatCurrentScoreFormat(2)).toBe("V2");
    expect(formatCurrentScoreFormat(undefined)).toBeNull();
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
        sourceBpm: 100,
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
      sourceBpm: 100,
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

  it("keeps old data source BPM and provenance unknown instead of using the parser default", () => {
    const oldMetadata = {
      ...createLocalSongMetadata({
        name: "Old song",
        bpm: 120,
        bitsPerPage: 16,
        pitchLevel: 0,
        isComposed: false,
        songNotes: [{ time: 0, key: "Key0" }],
      }),
    };
    delete oldMetadata.longNoteCount;
    delete oldMetadata.sourceBpm;
    delete oldMetadata.sourceFormat;

    const info = getStoredLocalScoreInfo({
      id: "local-old",
      importedAt: 1,
      metadata: oldMetadata,
      source: "local-import",
    });

    expect(oldMetadata.bpm).toBe(120);
    expect(info).toEqual({});
    expect(formatScoreInfoBpm(info?.sourceBpm)).toBeNull();
  });
});
