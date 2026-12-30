// SPDX-FileCopyrightText: 2026 Whitewind0987 and contributors
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, it } from "vitest";
import {
  parseScoreFileSongAtIndex,
  parseScoreFileBytes,
  parseScoreFileContent,
  ScoreFileImportError,
  type ScoreFileImportErrorCode,
} from "./scoreFileImport";
import {
  MAX_SCORE_FILE_BYTES,
  MAX_SKY_SHEET_BPM,
  MAX_SKY_SHEET_COLUMNS,
  MAX_SKY_SHEET_TIME_MS,
  MAX_SKY_SHEET_TRACKS,
} from "./scoreImportLimits";
import { parseSkySheetSong } from "./skySheetImport";

function expectImportError(
  run: () => unknown,
  code: ScoreFileImportErrorCode,
) {
  let caught: unknown;

  try {
    run();
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(ScoreFileImportError);
  expect((caught as ScoreFileImportError).code).toBe(code);
}

function expectSkySheetError(
  value: unknown,
  code: ScoreFileImportErrorCode,
) {
  expectImportError(() => parseSkySheetSong(value), code);
}

function createLegacyHybridSong() {
  return {
    name: "Legacy hybrid",
    type: "composed",
    version: 3,
    bpm: 330,
    pitch: "C",
    data: { appName: "Sky", isComposedVersion: true },
    instruments: [{ name: "Piano", pitch: "" }],
    columns: [
      [0, [[0, "1"]]],
      [0, []],
      [0, [[2, "1"]]],
    ],
    songNotes: [
      { key: "1Key0", time: 100 },
      { key: "1Key2", time: 462 },
    ],
  };
}

function createV5ComposedSong(overrides: Record<string, unknown> = {}) {
  return {
    name: "Nightly v5 sample",
    type: "composed",
    version: 5,
    bpm: 120,
    pitch: "C",
    data: { appName: "Sky", isComposedVersion: true },
    columnTempos: [0, 1, 0, 2, 0, 0],
    tracks: [
      {
        instrument: { name: "Piano", pitch: "" },
        notes: [
          [0, 60],
          [2, 64, 2],
          [5, 60],
        ],
      },
      {
        instrument: { name: "Flute", pitch: "" },
        notes: [
          [0, 60],
          [2, 67, 2],
          [4, 72],
          [5, 60],
        ],
      },
    ],
    ...overrides,
  };
}

function createV4RecordedSong(overrides: Record<string, unknown> = {}) {
  return {
    name: "Nightly v4 recorded sample",
    type: "recorded",
    version: 4,
    bpm: 90,
    pitch: "D",
    data: { appName: "Sky", isComposedVersion: false },
    tracks: [
      {
        instrument: { name: "Piano", pitch: "" },
        notes: [
          [62, 250],
          [66, 500, 1250],
          [64, 750],
        ],
      },
      {
        instrument: { name: "GrandPiano", pitch: "" },
        notes: [
          [62, 250, 3000],
          [69, 500],
        ],
      },
    ],
    ...overrides,
  };
}

describe("SkySheet composed tracks", () => {
  it("merges tracks with rests, chords, tempo changes, sustains, and duplicate keys", () => {
    const song = parseSkySheetSong(createV5ComposedSong());

    expect(song).toMatchObject({
      formatVersion: 2,
      name: "Nightly v5 sample",
      bpm: 120,
      bitsPerPage: 16,
      pitchLevel: 0,
      isComposed: true,
    });
    expect(song.songNotes).toEqual([
      { key: "Key0", time: 100 },
      { key: "Key2", time: 850, duration: 625 },
      { key: "Key4", time: 850, duration: 625 },
      { key: "Key7", time: 1475 },
      { key: "Key0", time: 1975 },
    ]);
  });

  it("rounds absolute onsets at a fractional millisecond BPM", () => {
    const song = parseSkySheetSong({
      name: "Fractional BPM",
      type: "composed",
      version: 5,
      bpm: 330,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: true },
      columnTempos: [0, 0, 0],
      tracks: [
        {
          instrument: { name: "Piano", pitch: "" },
          notes: [
            [0, 60],
            [2, 62],
          ],
        },
      ],
    });

    expect(song.songNotes).toEqual([
      { key: "Key0", time: 100 },
      { key: "Key1", time: 464 },
    ]);
  });
});

describe("SkySheet recorded tracks", () => {
  it("keeps absolute milliseconds and merges duplicate keys with the longest hold", () => {
    const song = parseSkySheetSong(createV4RecordedSong());

    expect(song).toMatchObject({
      formatVersion: 2,
      name: "Nightly v4 recorded sample",
      bpm: 90,
      bitsPerPage: 16,
      pitchLevel: 2,
      isComposed: false,
    });
    expect(song.songNotes).toEqual([
      { key: "Key0", time: 250, duration: 3000 },
      { key: "Key2", time: 500, duration: 1250 },
      { key: "Key4", time: 500 },
      { key: "Key1", time: 750 },
    ]);
  });
});

describe("SkySheet version-specific pitch semantics", () => {
  it("restores 15-key positions from nominal ids and the effective basepoint", () => {
    const v4Composed = parseSkySheetSong({
      name: "v4 nominal",
      type: "composed",
      version: 4,
      bpm: 60,
      pitch: "D",
      data: { appName: "Sky", isComposedVersion: true },
      columnTempos: [0],
      tracks: [
        {
          instrument: { name: "Piano", pitch: "" },
          notes: [[0, 60]],
        },
      ],
    });
    const v3Recorded = parseSkySheetSong({
      name: "v3 nominal",
      type: "recorded",
      version: 3,
      bpm: 90,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: false },
      tracks: [
        {
          instrument: { name: "Piano", pitch: "D" },
          notes: [
            [60, 100],
            [62, 200],
          ],
        },
      ],
    });
    const v5Composed = parseSkySheetSong(createV5ComposedSong());

    expect(v4Composed.songNotes).toEqual([{ key: "Key0", time: 100 }]);
    expect(v3Recorded.songNotes).toEqual([
      { key: "Key1", time: 100 },
      { key: "Key2", time: 200 },
    ]);
    expect(v5Composed.songNotes[0]).toEqual({ key: "Key0", time: 100 });
  });

  it("maps a D-key F# back to Key2 and merges equal actual pitches across tracks", () => {
    const song = parseSkySheetSong({
      name: "D key and track basepoint",
      type: "composed",
      version: 5,
      bpm: 120,
      pitch: "D",
      data: { appName: "Sky", isComposedVersion: true },
      columnTempos: [0, 0],
      tracks: [
        {
          instrument: { name: "Piano", pitch: "" },
          notes: [
            [0, 66],
            [1, 62],
          ],
        },
        {
          instrument: { name: "Piano", pitch: "E" },
          notes: [[0, 66]],
        },
      ],
    });

    expect(song.songNotes).toEqual([
      { key: "Key2", time: 100 },
      { key: "Key0", time: 600 },
    ]);
  });

  it("keeps different actual pitches distinct when tracks use different basepoints", () => {
    const song = parseSkySheetSong({
      name: "Track collision",
      type: "composed",
      version: 5,
      bpm: 120,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: true },
      columnTempos: [0],
      tracks: [
        {
          instrument: { name: "Piano", pitch: "" },
          notes: [[0, 60]],
        },
        {
          instrument: { name: "Piano", pitch: "D" },
          notes: [[0, 62]],
        },
      ],
    });

    expect(song.songNotes).toEqual([
      { key: "Key0", time: 100 },
      { key: "Key1", time: 100 },
    ]);
  });

  it("rejects a playable track note that falls outside the song target layout", () => {
    expectSkySheetError(
      {
        name: "Outside target layout",
        type: "composed",
        version: 5,
        bpm: 120,
        pitch: "C",
        data: { appName: "Sky", isComposedVersion: true },
        columnTempos: [0],
        tracks: [
          {
            instrument: { name: "Piano", pitch: "D" },
            notes: [[0, 66]],
          },
        ],
      },
      "skysheetNoteUnmappable",
    );
  });

  it("uses instrument sounding ranges and rejects unplayable or out-of-layout notes", () => {
    const bells = parseSkySheetSong(
      createV5ComposedSong({
        columnTempos: [0],
        tracks: [
          {
            instrument: { name: "Bells", pitch: "" },
            notes: [[0, 67]],
          },
        ],
      }),
    );

    expect(bells.songNotes).toEqual([{ key: "Key4", time: 100 }]);
    expectSkySheetError(
      createV5ComposedSong({
        columnTempos: [0],
        tracks: [
          {
            instrument: { name: "Bells", pitch: "" },
            notes: [[0, 64]],
          },
        ],
      }),
      "skysheetNoteUnmappable",
    );
    expectSkySheetError(
      createV5ComposedSong({
        pitch: "C",
        columnTempos: [0],
        tracks: [
          {
            instrument: { name: "Contrabass", pitch: "" },
            notes: [[0, 62]],
          },
        ],
      }),
      "skysheetNoteUnmappable",
    );
  });
});

describe("SkySheet legacy columns", () => {
  it("decodes hex layer masks, tempo changers, rests, and instrument overrides", () => {
    const song = parseSkySheetSong({
      name: "Legacy columns",
      type: "composed",
      version: 3,
      bpm: 120,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: true },
      instruments: [
        { name: "Piano", pitch: "" },
        { name: "Piano", pitch: "D" },
      ],
      columns: [
        [0, [[0, "1"]]],
        [1, [[0, "3"]]],
        [0, []],
        [0, [[4, "2"]]],
      ],
    });

    expect(song).toMatchObject({
      formatVersion: 1,
      bpm: 120,
      isComposed: true,
      songNotes: [
        { key: "Key0", time: 100 },
        { key: "Key0", time: 600 },
        { key: "Key1", time: 600 },
        { key: "Key5", time: 1350 },
      ],
    });
  });

  it("keeps the v1 reversed binary layer quirk distinct from v3 hex layers", () => {
    const base = {
      name: "Legacy layer encoding",
      type: "composed",
      bpm: 120,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: true },
      instruments: [
        { name: "Piano", pitch: "" },
        { name: "Bells", pitch: "" },
      ],
      columns: [[0, [[2, "01"]]]],
    };
    const v1 = parseSkySheetSong({ ...base, version: 1 });
    const v3 = parseSkySheetSong({ ...base, version: 3 });

    expect(v1.songNotes).toEqual([{ key: "Key4", time: 100 }]);
    expect(v3.songNotes).toEqual([{ key: "Key2", time: 100 }]);
  });
});

describe("SkySheet legacy recorded notes", () => {
  it("decodes v1 flat notes, hex layer masks, chords, and duplicate tracks", () => {
    const song = parseSkySheetSong({
      name: "Legacy recorded",
      version: 1,
      bpm: 240,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: false },
      instruments: ["Piano", "Piano"],
      notes: [
        [0, 100],
        [4, 200, "3"],
        [7, 200, "2"],
      ],
    });

    expect(song).toMatchObject({
      formatVersion: 1,
      isComposed: false,
      songNotes: [
        { key: "Key0", time: 100 },
        { key: "Key4", time: 200 },
        { key: "Key7", time: 200 },
      ],
    });
  });
});

describe("SkySheet content detection and encoding", () => {
  it("imports Nightly content from a JSON array or a single top-level object", () => {
    const rawSong = createV5ComposedSong({
      columnTempos: [0],
      tracks: [
        {
          instrument: { name: "Piano", pitch: "" },
          notes: [[0, 60]],
        },
      ],
    });
    const fromArray = parseScoreFileContent(JSON.stringify([rawSong]));
    const fromObject = parseScoreFileContent(JSON.stringify(rawSong));
    const minimalV5 = parseSkySheetSong({
      name: "Minimal v5",
      version: 5,
      bpm: 120,
      columnTempos: [0],
      tracks: [{ notes: [[0, 60]] }],
    });

    expect(fromArray).toHaveLength(1);
    expect(fromArray[0]?.songNotes).toEqual([{ key: "Key0", time: 100 }]);
    expect(fromObject[0]?.songNotes).toEqual([{ key: "Key0", time: 100 }]);
    expect(minimalV5.songNotes).toEqual([{ key: "Key0", time: 100 }]);
  });

  it("keeps legacy hybrid songNotes timing while new hybrid files use native tracks", () => {
    const legacyContent = JSON.stringify([createLegacyHybridSong()]);
    const [legacy] = parseScoreFileContent(legacyContent);

    expect(legacy.songNotes).toEqual([
      { key: "1Key0", time: 100 },
      { key: "1Key2", time: 462 },
    ]);
    expect(legacy.formatVersion).toBeUndefined();
    expect(parseScoreFileSongAtIndex(legacyContent, 0)).toEqual(legacy);

    const nativeContent = JSON.stringify([
      createV5ComposedSong({
        songNotes: [{ key: "1Key0", time: 1 }],
      }),
    ]);
    const [native] = parseScoreFileContent(nativeContent);

    expect(native.songNotes[0]).toEqual({ key: "Key0", time: 100 });
    expect(native.songNotes[1]).toEqual({
      key: "Key2",
      time: 850,
      duration: 625,
    });
    expect(native.songNotes[native.songNotes.length - 1]?.time).toBe(1975);
    expect(parseScoreFileSongAtIndex(nativeContent, 0)).toEqual(native);
  });

  it("returns the same song through normal and indexed import entry points", () => {
    const legacy = createLegacyHybridSong();
    const native = createV5ComposedSong({
      songNotes: [{ key: "1Key0", time: 999 }],
    });
    const content = JSON.stringify([legacy, native]);
    const normal = parseScoreFileContent(content);

    expect(parseScoreFileSongAtIndex(content, 0)).toEqual(normal[0]);
    expect(parseScoreFileSongAtIndex(content, 1)).toEqual(normal[1]);
    expect(parseScoreFileSongAtIndex(JSON.stringify(native), 0)).toEqual(
      parseScoreFileContent(JSON.stringify(native))[0],
    );
    expect(parseScoreFileSongAtIndex(JSON.stringify(native), 1)).toBeNull();
  });

  it("imports a single legacy hybrid object with columns and preserves songNotes", () => {
    const content = JSON.stringify(createLegacyHybridSong());
    const normal = parseScoreFileContent(content);

    expect(normal).toHaveLength(1);
    expect(normal[0]?.songNotes).toEqual([
      { key: "1Key0", time: 100 },
      { key: "1Key2", time: 462 },
    ]);
    expect(parseScoreFileSongAtIndex(content, 0)).toEqual(normal[0]);
    expect(parseScoreFileSongAtIndex(content, 1)).toBeNull();
  });

  it("reads a Nightly sheet saved as UTF-16 with a byte-order mark", () => {
    const name = "编码测试 SkySheet";
    const json = JSON.stringify([createV5ComposedSong({ name })]);
    const buffer = new ArrayBuffer((json.length + 1) * 2);
    const view = new DataView(buffer);
    view.setUint16(0, 0xfeff, true);

    for (let index = 0; index < json.length; index++) {
      view.setUint16((index + 1) * 2, json.charCodeAt(index), true);
    }

    expect(parseScoreFileBytes(buffer)).toMatchObject([{ name }]);
  });
});

describe("SkySheet muted tracks", () => {
  it("skips explicitly muted tracks in current and legacy formats", () => {
    const current = parseSkySheetSong(
      createV5ComposedSong({
        columnTempos: [0, 0],
        tracks: [
          {
            instrument: { muted: true, name: "Piano", pitch: "" },
            notes: [
              [0, 60],
              [1, 62],
            ],
          },
          {
            instrument: { muted: false, name: "Piano", pitch: "" },
            notes: [[0, 64]],
          },
        ],
      }),
    );
    const legacy = parseSkySheetSong({
      name: "Legacy muted track",
      type: "composed",
      version: 3,
      bpm: 120,
      pitch: "C",
      data: { appName: "Sky", isComposedVersion: true },
      instruments: [
        { muted: true, name: "Bells", pitch: "" },
        { muted: false, name: "Piano", pitch: "" },
      ],
      columns: [[0, [[2, "3"]]]],
    });

    expect(current.songNotes).toEqual([{ key: "Key2", time: 100 }]);
    expect(legacy.songNotes).toEqual([{ key: "Key2", time: 100 }]);
  });
});

describe("SkySheet input limits", () => {
  it("rejects files larger than 10 MiB", () => {
    expectImportError(
      () => parseScoreFileBytes(new ArrayBuffer(MAX_SCORE_FILE_BYTES + 1)),
      "scoreFileTooLarge",
    );
  });

  it("rejects excessive tracks, columns, notes, BPM, and time values", () => {
    expectSkySheetError(
      createV5ComposedSong({
        columnTempos: [0],
        tracks: Array.from({ length: MAX_SKY_SHEET_TRACKS + 1 }, () => ({
          instrument: { name: "Piano", pitch: "" },
          notes: [],
        })),
      }),
      "skysheetTooManyTracks",
    );
    expectSkySheetError(
      createV5ComposedSong({
        bpm: MAX_SKY_SHEET_BPM,
        columnTempos: Array.from({ length: MAX_SKY_SHEET_COLUMNS + 1 }, () => 0),
        tracks: [],
      }),
      "skysheetTooManyColumns",
    );
    expectSkySheetError(
      createV4RecordedSong({
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: Array.from({ length: 150_000 }, (_, index) => [
              62,
              index * 10,
            ]),
          },
        ],
      }),
      "skysheetTooManyNotes",
    );
    expectSkySheetError(
      createV5ComposedSong({ bpm: MAX_SKY_SHEET_BPM + 1 }),
      "skysheetBpmOutOfRange",
    );
    expectSkySheetError(
      createV4RecordedSong({
        pitch: "C",
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [[60, MAX_SKY_SHEET_TIME_MS + 1]],
          },
        ],
      }),
      "skysheetTimeOutOfRange",
    );
  });
});

describe("SkySheet validation and boundaries", () => {
  it.each([
    [createV5ComposedSong({ version: 6 }), "skysheetVersionUnsupported"],
    [createV4RecordedSong({ version: 5 }), "skysheetVersionUnsupported"],
    [createV5ComposedSong({ type: "vsrg", columnTempos: undefined }), "skysheetSongTypeUnsupported"],
    [
      createV5ComposedSong({ data: { appName: "Genshin", isComposedVersion: true } }),
      "skysheetAppUnsupported",
    ],
  ])("rejects unsupported Nightly metadata", (song, code) => {
    expectSkySheetError(song, code as ScoreFileImportErrorCode);
  });

  it("rejects notes that cannot map losslessly to the 15-key layout", () => {
    expectSkySheetError(
      createV5ComposedSong({
        columnTempos: [0],
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [[0, 61]],
          },
        ],
      }),
      "skysheetNoteUnmappable",
    );
    expectSkySheetError(
      createV4RecordedSong({
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [[84, 100]],
          },
        ],
      }),
      "skysheetNoteUnmappable",
    );
  });

  it("rejects invalid BPM, tempo changer, span, layer, and track data", () => {
    expectSkySheetError(
      createV5ComposedSong({ bpm: 0 }),
      "skysheetBpmOutOfRange",
    );
    expectSkySheetError(
      createV5ComposedSong({ columnTempos: [0, 4] }),
      "skysheetColumnTempoInvalid",
    );
    expectSkySheetError(
      createV5ComposedSong({
        columnTempos: [0],
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [[0, 60, 2]],
          },
        ],
      }),
      "skysheetNoteInvalid",
    );
    expectSkySheetError(
      {
        name: "Bad layer",
        type: "composed",
        version: 3,
        bpm: 120,
        pitch: "C",
        data: { appName: "Sky", isComposedVersion: true },
        columns: [[0, [[0, "xyz"]]]],
      },
      "skysheetLayerInvalid",
    );
    expectSkySheetError(
      createV5ComposedSong({
        tracks: [{ instrument: { name: "Piano", pitch: "" }, notes: "bad" }],
      }),
      "skysheetTrackInvalid",
    );
    expectSkySheetError(
      {
        name: "Unsupported legacy instrument",
        type: "composed",
        version: 3,
        bpm: 120,
        pitch: "C",
        data: { appName: "Sky", isComposedVersion: true },
        instruments: [{ name: "Cymbals", pitch: "" }],
        columns: [[0, [[0, "1"]]]],
      },
      "skysheetInstrumentUnsupported",
    );
  });

  it("enforces the 60000 ms duration cap and accepts exact boundary values", () => {
    const atCap = parseSkySheetSong(
      createV4RecordedSong({
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [
              [62, 100, 60000],
              [64, 200, 0],
            ],
          },
        ],
      }),
    );

    expect(atCap.formatVersion).toBe(2);
    expect(atCap.songNotes).toEqual([
      { key: "Key0", time: 100, duration: 60000 },
      { key: "Key1", time: 200 },
    ]);
    expectSkySheetError(
      createV4RecordedSong({
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [[62, 100, 60001]],
          },
        ],
      }),
      "skysheetNoteDurationUnsupported",
    );
  });

  it("accepts an empty timeline without inventing notes", () => {
    const empty = parseSkySheetSong(
      createV5ComposedSong({
        columnTempos: [],
        tracks: [],
      }),
    );

    expect(empty.songNotes).toEqual([]);
    expect(empty.formatVersion).toBe(1);
  });
});
