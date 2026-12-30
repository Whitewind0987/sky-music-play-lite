import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState } from "react";
import type { UiText } from "../i18n/uiText";
import {
  getLibrarySongFormatVersion,
  getLibrarySongName,
  getLibrarySongNoteCount,
  getLibrarySongRawDurationMs,
} from "../lib/libraryCollections";
import {
  formatCurrentScoreFormat,
  formatScoreInfoBpm,
  formatScoreInfoDuration,
  formatScoreInfoSource,
  getStoredLocalScoreInfo,
} from "../lib/scoreInfo";
import type {
  LibrarySong,
  ScoreInfoDetails,
} from "../types/library";

type ScoreInfoDialogProps = {
  librarySong: LibrarySong;
  loadScoreInfo: (songId: string) => Promise<ScoreInfoDetails>;
  onClose: () => void;
  playCount: number;
  text: UiText["library"];
};

export function ScoreInfoDialog({
  librarySong,
  loadScoreInfo,
  onClose,
  playCount,
  text,
}: ScoreInfoDialogProps) {
  const [details, setDetails] = useState<ScoreInfoDetails | null>(() =>
    getStoredLocalScoreInfo(librarySong),
  );
  const [isLoading, setIsLoading] = useState(true);
  const loadScoreInfoRef = useRef(loadScoreInfo);
  loadScoreInfoRef.current = loadScoreInfo;

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    void loadScoreInfoRef
      .current(librarySong.id)
      .then((loadedDetails) => {
        if (isCancelled) {
          return;
        }

        setDetails((currentDetails) => ({
          ...(currentDetails ?? {}),
          ...loadedDetails,
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [librarySong.id]);

  const songName = getLibrarySongName(librarySong);
  const rawDurationMs =
    librarySong.source === "built-in" &&
    !librarySong.isBuiltInLoaded &&
    librarySong.builtInDurationMs === undefined
      ? undefined
      : getLibrarySongRawDurationMs(librarySong);
  const noteCount =
    librarySong.source === "built-in" && !librarySong.isBuiltInLoaded
      ? librarySong.builtInNoteCount
      : getLibrarySongNoteCount(librarySong);
  const infoText = text.scoreInfo;
  const unknown = infoText.unknown;
  const rows: Array<{ label: string; value: string }> = [
    { label: infoText.fields.name, value: songName },
    { label: infoText.fields.author, value: details?.author ?? unknown },
    { label: infoText.fields.arranger, value: details?.arranger ?? unknown },
    {
      label: infoText.fields.format,
      value: formatScoreInfoSource(details, {
        formats: infoText.formats,
        unknown,
        versionUnknown: infoText.versionUnknown,
      }),
    },
    {
      label: infoText.fields.currentFormat,
      value:
        formatCurrentScoreFormat(getLibrarySongFormatVersion(librarySong)) ??
        unknown,
    },
    {
      label: infoText.fields.bpm,
      value: formatScoreInfoBpm(details?.sourceBpm) ?? unknown,
    },
    {
      label: infoText.fields.duration,
      value: formatScoreInfoDuration(rawDurationMs) ?? unknown,
    },
    {
      label: infoText.fields.notes,
      value:
        typeof noteCount === "number" && Number.isFinite(noteCount)
          ? String(noteCount)
          : unknown,
    },
    {
      label: infoText.fields.longNotes,
      value:
        typeof details?.longNoteCount === "number"
          ? String(details.longNoteCount)
          : unknown,
    },
    { label: infoText.fields.playCount, value: String(playCount) },
  ];

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="library-dialog-backdrop">
          <Dialog.Content
            className="score-info-dialog"
            aria-describedby={undefined}
            aria-busy={isLoading}
          >
            <div className="library-collect-dialog-header">
              <Dialog.Title asChild>
                <h3>{infoText.title}</h3>
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label={text.closeDialog}>
                  {text.closeDialog}
                </button>
              </Dialog.Close>
            </div>
            <dl className="score-info-list">
              {rows.map((row) => (
                <div className="score-info-row" key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
            {isLoading ? (
              <p className="score-info-loading" role="status">
                {infoText.loading}
              </p>
            ) : null}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
