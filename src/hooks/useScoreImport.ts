import { useLayoutEffect, useRef } from "react";
import { pickScoreImportFiles, type ScoreImportFile } from "../lib/tauriApi";

export function useScoreImport({
  playbackActive,
  importFiles,
  onBlocked,
  onPickerError,
  pickerTitle,
}: {
  playbackActive: boolean;
  importFiles: (files: ScoreImportFile[]) => Promise<void>;
  onBlocked: () => void;
  onPickerError: () => void;
  pickerTitle: string;
}) {
  const playbackActiveRef = useRef(playbackActive);
  const pickerPendingRef = useRef(false);

  useLayoutEffect(() => {
    playbackActiveRef.current = playbackActive;
  }, [playbackActive]);

  function handleImportScoreFiles(files: ScoreImportFile[]) {
    if (playbackActiveRef.current) {
      onBlocked();
      return;
    }
    void importFiles(files);
  }

  async function handleChooseScoreFiles() {
    if (playbackActiveRef.current || pickerPendingRef.current) return;

    pickerPendingRef.current = true;
    try {
      const files = await pickScoreImportFiles(pickerTitle);
      if (files.length > 0) handleImportScoreFiles(files);
    } catch {
      onPickerError();
    } finally {
      pickerPendingRef.current = false;
    }
  }

  return { handleChooseScoreFiles, handleImportScoreFiles };
}
