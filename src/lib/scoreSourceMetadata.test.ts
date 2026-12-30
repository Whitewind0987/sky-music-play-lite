import { describe, expect, it } from "vitest";
import {
  createLocalSongMetadata,
} from "./libraryCollections";
import {
  countLongNotes,
  extractScoreSourceMetadata,
  normalizeScoreSourceMetadata,
} from "./scoreSourceMetadata";
import {
  parseScoreFileContentWithMetadata,
} from "./scoreFileImport";

const TEST_SHEET_DECRYPT_KEY = "TB,R&Q}-ULFXF7={nU7v?fy#Khr9Mhuu";
const TEST_SHEET_DECRYPT_SIGNATURE = "ztB_kaFeQe/wa8Kq{r_jz!r=P])hQL(f";

function encryptSongNotesForTest(notes: unknown) {
  const plaintext = `${JSON.stringify(notes)}${TEST_SHEET_DECRYPT_SIGNATURE}`;

  return Array.from(plaintext).map((character, index) => {
    const keyCharCode = TEST_SHEET_DECRYPT_KEY.charCodeAt(
      index % TEST_SHEET_DECRYPT_KEY.length,
    );

    return character.charCodeAt(0) + keyCharCode - 100;
  });
}

describe("original score source metadata", () => {
  it("keeps SkyStudio metadata without inventing a format version", () => {
    const [entry] = parseScoreFileContentWithMetadata(
      JSON.stringify([
        {
          name: "SkyStudio Song",
          author: "Original Artist",
          arrangedBy: "Arranger",
          transcribedBy: "Transcriber",
          bpm: 120,
          bitsPerPage: 16,
          pitchLevel: 0,
          isComposed: false,
          songNotes: [
            { time: 0, key: "1Key0" },
            { time: 500, key: "1Key1" },
          ],
        },
      ]),
    );

    expect(entry?.sourceMetadata).toEqual({
      arranger: "Arranger",
      author: "Original Artist",
      sourceBpm: 120,
      sourceFormat: "skystudio",
    });
    expect(entry?.sourceMetadata.sourceVersion).toBeUndefined();
    expect(countLongNotes(entry?.song.songNotes ?? [])).toBe(0);
  });

  it("records scores-v2 version separately from normalized playback data", () => {
    const [entry] = parseScoreFileContentWithMetadata(
      JSON.stringify([
        {
          name: "scores-v2 Song",
          formatVersion: 2,
          author: "Composer",
          bpm: 120,
          bitsPerPage: 16,
          pitchLevel: 0,
          isComposed: true,
          songNotes: [
            { time: 0, key: "1Key0" },
            { time: 500, key: "1Key1", duration: 1200 },
          ],
        },
      ]),
    );

    expect(entry?.song.formatVersion).toBe(2);
    expect(entry?.sourceMetadata).toEqual({
      author: "Composer",
      sourceBpm: 120,
      sourceFormat: "scores-v2",
      sourceVersion: 2,
    });
    expect(countLongNotes(entry?.song.songNotes ?? [])).toBe(1);
  });

  it("marks encrypted scores without pretending they are scores-v2", () => {
    const [entry] = parseScoreFileContentWithMetadata(
      JSON.stringify([
        {
          name: "Encrypted Song",
          author: "Encrypted Author",
          isEncrypted: true,
          songNotes: encryptSongNotesForTest([
            { time: 0, key: "1Key0" },
            { time: 250, key: "1Key2" },
          ]),
        },
      ]),
    );

    expect(entry?.sourceMetadata).toEqual({
      author: "Encrypted Author",
      sourceFormat: "encrypted",
    });
    expect(entry?.song.songNotes).toHaveLength(2);
    expect(entry?.sourceMetadata.sourceVersion).toBeUndefined();
  });

  it("keeps SkySheet source version instead of its normalized scores-v2 output", () => {
    const [entry] = parseScoreFileContentWithMetadata(
      JSON.stringify({
        name: "SkySheet v5 Song",
        type: "composed",
        version: 5,
        bpm: 120,
        pitch: "C",
        author: "SkySheet Author",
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
        ],
      }),
    );

    expect(entry?.song.formatVersion).toBe(2);
    expect(entry?.sourceMetadata).toEqual({
      author: "SkySheet Author",
      sourceBpm: 120,
      sourceFormat: "skysheet",
      sourceVariant: "composed",
      sourceVersion: 5,
    });
    expect(entry?.sourceMetadata.sourceFormat).not.toBe("scores-v2");
    expect(countLongNotes(entry?.song.songNotes ?? [])).toBeGreaterThan(0);
  });

  it("recognizes legacy SkySheet entries stored in array files", () => {
    const [entry] = parseScoreFileContentWithMetadata(
      JSON.stringify([
        {
          name: "Legacy SkySheet Song",
          type: "composed",
          version: 3,
          bpm: 120,
          pitch: "C",
          bitsPerPage: 16,
          pitchLevel: 0,
          isComposed: true,
          songNotes: [{ time: 0, key: "Key0" }],
          columns: [],
          author: "Legacy Author",
          arrangedBy: "Legacy Arranger",
        },
      ]),
    );

    expect(entry?.song.formatVersion).toBeUndefined();
    expect(entry?.sourceMetadata).toEqual({
      arranger: "Legacy Arranger",
      author: "Legacy Author",
      sourceBpm: 120,
      sourceFormat: "skysheet",
      sourceVariant: "composed",
      sourceVersion: 3,
    });
  });

  it("does not infer a source format from normalized internal metadata", () => {
    const raw = {
      name: "Unlabelled Song",
      bpm: 120,
      bitsPerPage: 16,
      pitchLevel: 0,
      isComposed: false,
      songNotes: [{ time: 0, key: "1Key0" }],
    };
    const metadata = createLocalSongMetadata(
      raw,
      {
        sourceFormat: "skysheet",
        sourceVariant: "composed",
        sourceVersion: 5,
      },
    );

    expect(metadata.formatVersion).toBe(1);
    expect(metadata.sourceFormat).toBe("skysheet");
    expect(metadata.sourceVersion).toBe(5);
    expect(normalizeScoreSourceMetadata({ formatVersion: 2 })).toEqual({});
    expect(
      normalizeScoreSourceMetadata({
        sourceFormat: "scores-v2",
        sourceVersion: "2",
      }),
    ).toEqual({ sourceFormat: "scores-v2" });
    expect(extractScoreSourceMetadata(raw)).toEqual({
      sourceBpm: 120,
      sourceFormat: "skystudio",
    });
  });

  it("falls back to transcribedBy for arranger without inventing an author", () => {
    const [entry] = parseScoreFileContentWithMetadata(
      JSON.stringify([
        {
          name: "Transcribed Song",
          transcribedBy: "Scribe",
          bpm: 96,
          songNotes: [{ time: 0, key: "1Key0" }],
        },
      ]),
    );

    expect(entry?.sourceMetadata).toEqual({
      arranger: "Scribe",
      sourceBpm: 96,
      sourceFormat: "skystudio",
    });
    expect(entry?.sourceMetadata.author).toBeUndefined();
  });

  it("keeps missing BPM unknown while playback keeps parser defaults", () => {
    const [skyStudio] = parseScoreFileContentWithMetadata(
      JSON.stringify([
        {
          name: "No BPM SkyStudio",
          songNotes: [{ time: 0, key: "1Key0" }],
        },
      ]),
    );
    const [skySheetRecorded] = parseScoreFileContentWithMetadata(
      JSON.stringify({
        name: "No BPM SkySheet",
        type: "recorded",
        version: 4,
        pitch: "C",
        data: { appName: "Sky", isComposedVersion: false },
        tracks: [
          {
            instrument: { name: "Piano", pitch: "" },
            notes: [[62, 250]],
          },
        ],
      }),
    );

    expect(skyStudio?.song.bpm).toBe(120);
    expect(skyStudio?.sourceMetadata.sourceBpm).toBeUndefined();
    expect(skySheetRecorded?.song.bpm).toBe(220);
    expect(skySheetRecorded?.sourceMetadata).toMatchObject({
      sourceFormat: "skysheet",
      sourceVariant: "recorded",
      sourceVersion: 4,
    });
    expect(skySheetRecorded?.sourceMetadata.sourceBpm).toBeUndefined();
  });
});
