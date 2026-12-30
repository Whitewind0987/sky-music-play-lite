// SPDX-FileCopyrightText: 2026 Whitewind0987 and contributors
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, it } from "vitest";
import {
  parseScoreFileBytes,
  parseScoreFileContent,
  ScoreFileImportError,
  type ScoreFileImportErrorCode,
} from "./scoreFileImport";
import { parseSkySheetSong } from "./skySheetImport";

function expectSkySheetError(
  value: unknown,
  code: ScoreFileImportErrorCode,
) {
  let caught: unknown;

  try {
    parseSkySheetSong(value);
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(ScoreFileImportError);
  expect((caught as ScoreFileImportError).code).toBe(code);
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
          [60, 250],
          [64, 500, 1250],
          [62, 750],
        ],
      },
      {
        instrument: { name: "GrandPiano", pitch: "" },
        notes: [
          [60, 250, 3000],
          [67, 500],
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
  it("converts v3/v4 nominal ids through the effective basepoint and keeps v5 ids absolute", () => {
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

    expect(v4Composed.songNotes).toEqual([{ key: "Key1", time: 100 }]);
    expect(v3Recorded.songNotes).toEqual([
      { key: "Key1", time: 100 },
      { key: "Key2", time: 200 },
    ]);
    expect(v5Composed.songNotes[0]).toEqual({ key: "Key0", time: 100 });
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
        { name: "Piano", pitch: "D" },
      ],
      columns: [[0, [[0, "01"]]]],
    };
    const v1 = parseSkySheetSong({ ...base, version: 1 });
    const v3 = parseSkySheetSong({ ...base, version: 3 });

    expect(v1.songNotes).toEqual([{ key: "Key1", time: 100 }]);
    expect(v3.songNotes).toEqual([{ key: "Key0", time: 100 }]);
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
            notes: [[85, 100]],
          },
        ],
      }),
      "skysheetNoteUnmappable",
    );
  });

  it("rejects invalid BPM, tempo changer, span, layer, and track data", () => {
    expectSkySheetError(
      createV5ComposedSong({ bpm: 0 }),
      "skysheetFieldInvalid",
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
              [60, 100, 60000],
              [62, 200, 0],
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
            notes: [[60, 100, 60001]],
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
