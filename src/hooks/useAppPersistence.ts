// SPDX-FileCopyrightText: 2026 Whitewind0987 and contributors
// SPDX-License-Identifier: GPL-3.0-only

import { useEffect, useRef, useState } from "react";
import type { LibraryCategoryId } from "../components/AppShell";
import type { UiText, LanguageCode } from "../i18n/uiText";
import {
  buildPersistedAppData,
  getPersistedAppDataVersion,
  sanitizePersistedAppData,
} from "../lib/appData";
import { formatText } from "../lib/formatText";
import {
  migrateLegacyImportedScoreFallbacks,
  shouldRunTrustedStorageReconciliation,
} from "../lib/importedScoreLegacyMigration";
import {
  reconcilePersistedImportedScores,
  retainUnverifiedMigrationFallbackSongs,
} from "../lib/importedScoreReconciliation";
import { migrateImportedScoreStorageBeforeListing } from "../lib/importedScoreStorageMigration";
import {
  decideImportedScoreStorageTrust,
  recoverAndCleanupImportedScoreLibrary,
} from "../lib/importedScoreRecovery";
import {
  loadAppData,
  listImportedScoreFiles,
  migrateImportedScoreStorage,
  readImportedScoreSong,
  reconcileImportedScoreFiles,
  resolveImportedScoresDirectory,
  saveAppData,
  type AppLogEntry,
} from "../lib/tauriApi";
import type {
  ExperimentalInputPreferences,
  PersistedAppData,
} from "../types/appData";
import type {
  ExperimentalInputMode,
  TargetWindowCompatibilityProfile,
  TargetWindowMessageMethod,
} from "../types/experimentalInput";
import type { KeyMapping } from "../types/keyMapping";
import type {
  NoteIntervalDelayMs,
  PlaybackMode,
  PlaybackSpeed,
} from "../types/playbackOptions";
import type { PlaybackShortcuts } from "../types/playbackShortcuts";
import type {
  LikedSongEntry,
  LocalLibrarySong,
  MigrationFallbackSongs,
  UserPlaylist,
} from "../types/library";
import type { V1ToV2UpgradePreferences } from "../types/v1ToV2Upgrade";
import { normalizeUiScale, type UiScale } from "../lib/uiScale";
import type { LibrarySortingPreferences } from "../types/librarySorting";
import type { ThemeMode } from "../lib/theme";

export const normalAppDataSaveDebounceMs = 500;

export function getLibraryOrderSaveDelay(revision: number, savedRevision: number) {
  return revision !== savedRevision ? 0 : normalAppDataSaveDebounceMs;
}

type UseAppPersistenceOptions = {
  accentColor: string;
  persistedAlwaysOnTop: boolean;
  appendDetailedLog?: (entry: AppLogEntry) => void;
  appendLog: (entry: string) => void;
  applyAlwaysOnTop: (alwaysOnTop: boolean) => void;
  applyAccentColor: (accentColor: string) => void;
  applyConfirmBeforeExit: (confirmBeforeExit: boolean) => void;
  applyExperimentalInputPreferences: (
    preferences: PersistedAppData["experimentalInputPreferences"],
  ) => void;
  applyKeyMapping: (keyMapping: KeyMapping) => void;
  applyPlaybackSettings: (
    playbackSettings: PersistedAppData["playbackSettings"],
  ) => void;
  applyPlaybackShortcuts: (playbackShortcuts: PlaybackShortcuts) => void;
  applyScoreLibrary: (library: PersistedAppData["library"]) => void;
  applyThemeMode: (themeMode: ThemeMode) => void;
  applyUiScale: (uiScale: UiScale) => void;
  applyV1ToV2UpgradePreferences: (
    preferences: V1ToV2UpgradePreferences,
  ) => void;
  canSaveAppData?: boolean;
  confirmBeforeExit: boolean;
  experimentalInputEnabled: boolean;
  experimentalInputMode: ExperimentalInputMode;
  isShuffleEnabled: boolean;
  keyMapping: KeyMapping;
  language: LanguageCode;
  librarySongs: LocalLibrarySong[];
  librarySorting?: LibrarySortingPreferences;
  libraryOrderRevision?: number;
  likedSongs: LikedSongEntry[];
  migrationFallbackSongs: MigrationFallbackSongs;
  noteIntervalDelayMs: NoteIntervalDelayMs;
  playbackMode: PlaybackMode;
  playbackShortcuts: PlaybackShortcuts;
  playbackSpeed: PlaybackSpeed;
  previewAudio: PersistedAppData["playbackSettings"]["previewAudio"];
  playlists: UserPlaylist[];
  selectedLibraryCategory: LibraryCategoryId;
  selectedPlaylistId: string | null;
  selectedSongIndex: number | null;
  selectedWindowHwnd: string | null;
  selectedWindowSnapshot: ExperimentalInputPreferences["selectedWindowSnapshot"];
  setLanguage: (language: LanguageCode) => void;
  showNotice?: (message: string) => void;
  targetWindowCompatibilityProfile: TargetWindowCompatibilityProfile;
  targetWindowKeyHoldMs: number;
  targetWindowMessageMethod: TargetWindowMessageMethod;
  text: UiText["logs"];
  themeMode: ThemeMode;
  uiScale: UiScale;
  validCollectionSongIds?: string[];
  v1ToV2UpgradePreferences: V1ToV2UpgradePreferences;
};

export function canScheduleNormalAppDataPersistence({
  canSaveAppData,
  hasLoadedAppData,
  isNormalPersistenceEnabled,
}: {
  canSaveAppData: boolean;
  hasLoadedAppData: boolean;
  isNormalPersistenceEnabled: boolean;
}) {
  return (
    hasLoadedAppData &&
    canSaveAppData &&
    isNormalPersistenceEnabled
  );
}

export function applyLoadedV1ToV2UpgradePreferences(
  appData: PersistedAppData,
  applyPreferences: (preferences: V1ToV2UpgradePreferences) => void,
) {
  applyPreferences(appData.v1ToV2UpgradePreferences);
}

export function applyLoadedAlwaysOnTopPreference(
  appData: PersistedAppData,
  applyAlwaysOnTop: (alwaysOnTop: boolean) => void,
) {
  applyAlwaysOnTop(appData.alwaysOnTop);
}

export function applyFallbackAlwaysOnTopPreference(
  applyAlwaysOnTop: (alwaysOnTop: boolean) => void,
) {
  applyAlwaysOnTop(false);
}

export function finishFailedAppDataLoad({
  applyAlwaysOnTop,
  reportLoaded,
}: {
  applyAlwaysOnTop: (alwaysOnTop: boolean) => void;
  reportLoaded: () => void;
}) {
  applyFallbackAlwaysOnTopPreference(applyAlwaysOnTop);
  reportLoaded();
}

export function buildAppDataForPersistence(
  options: Parameters<typeof buildPersistedAppData>[0],
) {
  return buildPersistedAppData(options);
}

export function useAppPersistence({
  accentColor,
  persistedAlwaysOnTop,
  appendDetailedLog,
  appendLog,
  applyAlwaysOnTop,
  applyAccentColor,
  applyConfirmBeforeExit,
  applyExperimentalInputPreferences,
  applyKeyMapping,
  applyPlaybackSettings,
  applyPlaybackShortcuts,
  applyScoreLibrary,
  applyThemeMode,
  applyUiScale,
  applyV1ToV2UpgradePreferences,
  canSaveAppData = true,
  confirmBeforeExit,
  experimentalInputEnabled,
  experimentalInputMode,
  isShuffleEnabled,
  keyMapping,
  language,
  librarySongs,
  librarySorting,
  libraryOrderRevision = 0,
  likedSongs,
  migrationFallbackSongs,
  noteIntervalDelayMs,
  playbackMode,
  playbackShortcuts,
  playbackSpeed,
  previewAudio,
  playlists,
  selectedLibraryCategory,
  selectedPlaylistId,
  selectedSongIndex,
  selectedWindowHwnd,
  selectedWindowSnapshot,
  setLanguage,
  showNotice,
  targetWindowCompatibilityProfile,
  targetWindowKeyHoldMs,
  targetWindowMessageMethod,
  text,
  themeMode,
  uiScale,
  validCollectionSongIds,
  v1ToV2UpgradePreferences,
}: UseAppPersistenceOptions) {
  const saveTimerRef = useRef<number | null>(null);
  const savedLibraryOrderRevisionRef = useRef(libraryOrderRevision);
  const explicitlySavedAppDataSnapshotRef = useRef<string | null>(null);
  const currentImportedScoreStoragePathRef = useRef<string | null>(null);
  const importedScoreStoragePathRef = useRef<string | undefined>(undefined);
  const startupLibrarySongIdsRef = useRef<Set<string> | null>(null);
  const [hasLoadedAppData, setHasLoadedAppData] = useState(false);
  const [isNormalPersistenceEnabled, setIsNormalPersistenceEnabled] =
    useState(false);
  const [
    isImportedScoreReconciliationInProgress,
    setIsImportedScoreReconciliationInProgress,
  ] = useState(false);

  function buildCurrentPersistedAppData(
    nextConfirmBeforeExit = confirmBeforeExit,
  ) {
    const startupSongIds = startupLibrarySongIdsRef.current;
    if (
      currentImportedScoreStoragePathRef.current !== null &&
      startupSongIds !== null &&
      librarySongs.some(({ id }) => !startupSongIds.has(id))
    ) {
      importedScoreStoragePathRef.current =
        currentImportedScoreStoragePathRef.current;
    }

    return buildAppDataForPersistence({
      accentColor,
      alwaysOnTop: persistedAlwaysOnTop,
      confirmBeforeExit: nextConfirmBeforeExit,
      experimentalInputPreferences: {
        experimentalInputEnabled,
        experimentalInputMode,
        selectedWindowHwnd,
        selectedWindowSnapshot,
        targetWindowCompatibilityProfile,
        targetWindowKeyHoldMs,
        targetWindowMessageMethod,
      },
      isShuffleEnabled,
      importedScoreStoragePath: importedScoreStoragePathRef.current,
      keyMapping,
      language,
      librarySongs,
      librarySorting,
      likedSongs,
      migrationFallbackSongs,
      noteIntervalDelayMs,
      playbackMode,
      playbackShortcuts,
      playbackSpeed,
      previewAudio,
      playlists,
      selectedLibraryCategory,
      selectedPlaylistId,
      selectedSongIndex,
      themeMode,
      validCollectionSongIds,
      uiScale,
      v1ToV2UpgradePreferences,
    });
  }

  useEffect(() => {
    let isCancelled = false;

    async function loadPersistedAppData() {
      try {
        const rawAppData = await loadAppData();

        if (isCancelled) {
          return;
        }

        const sourceVersion =
          rawAppData === null ? 3 : getPersistedAppDataVersion(rawAppData);
        const appData =
          rawAppData === null
            ? buildCurrentPersistedAppData()
            : sanitizePersistedAppData(rawAppData);

        if (appData === null || sourceVersion === null) {
          appendLog(text.appDataInvalid);
          setIsNormalPersistenceEnabled(false);
          finishFailedAppDataLoad({
            applyAlwaysOnTop,
            reportLoaded: () => setHasLoadedAppData(true),
          });
          return;
        }

        let runtimeAppData = appData;
        const persistedStoragePathBeforeStartup =
          appData.importedScoreStoragePath;
        let canEnableNormalPersistence = true;
        let shouldPersistStartup = rawAppData === null;
        let currentStoragePath: string;

        if (rawAppData === null) {
          appendLog(text.appDataMissing);
        }

        try {
          currentStoragePath = await resolveImportedScoresDirectory();
          currentImportedScoreStoragePathRef.current = currentStoragePath;
          importedScoreStoragePathRef.current =
            persistedStoragePathBeforeStartup;
          setIsImportedScoreReconciliationInProgress(true);
          let didRunLegacyFallbackMigration = false;

          try {
            const legacyMigration = await migrateLegacyImportedScoreFallbacks({
              appData: runtimeAppData,
              currentStoragePath,
              reconcile: ({ librarySongs, migrationFallbackSongs }) =>
                reconcilePersistedImportedScores({
                  appendLog,
                  librarySongs,
                  migrationFallbackSongs,
                  reconcileImportedScoreFiles,
                  showNotice,
                  text,
                }),
            });
            runtimeAppData = legacyMigration.appData;
            didRunLegacyFallbackMigration =
              legacyMigration.didRunLegacyFallbackMigration;

            if (didRunLegacyFallbackMigration) {
              importedScoreStoragePathRef.current = currentStoragePath;
              shouldPersistStartup = true;
            }

            const fileMetadataForTrust = await listImportedScoreFiles();
            const trust = decideImportedScoreStorageTrust({
              currentStoragePath,
              fileMetadata: fileMetadataForTrust,
              librarySongs: runtimeAppData.library.librarySongs,
              persistedStoragePath:
                runtimeAppData.importedScoreStoragePath,
            });

            if (!trust.trusted) {
              appendLog(text.importedScoreStorageUntrusted);
              appendDetailedLog?.({
                details: {
                  currentStoragePath,
                  persistedStoragePath:
                    runtimeAppData.importedScoreStoragePath ?? null,
                  reason: trust.reason,
                },
                level: "warn",
                message: "Imported score storage directory is not trusted",
                source: "imported-score-storage",
              });
            } else {
              const originalFallbackSongs =
                runtimeAppData.library.migrationFallbackSongs ?? {};
              let remainingFallbackSongs = originalFallbackSongs;

              if (shouldRunTrustedStorageReconciliation(
                didRunLegacyFallbackMigration,
              )) {
                const report = await reconcilePersistedImportedScores({
                  appendLog,
                  librarySongs: runtimeAppData.library.librarySongs,
                  migrationFallbackSongs: originalFallbackSongs,
                  reconcileImportedScoreFiles,
                  showNotice,
                  text,
                });
                remainingFallbackSongs =
                  retainUnverifiedMigrationFallbackSongs(
                    originalFallbackSongs,
                    report,
                  );
              }

              runtimeAppData = {
                ...runtimeAppData,
                library: {
                  ...runtimeAppData.library,
                  ...(Object.keys(remainingFallbackSongs).length > 0
                    ? { migrationFallbackSongs: remainingFallbackSongs }
                    : { migrationFallbackSongs: undefined }),
                },
              };

              const { fileMetadata, protectedSongIds } =
                await migrateImportedScoreStorageBeforeListing({
                  librarySongs: runtimeAppData.library.librarySongs,
                  listFiles: listImportedScoreFiles,
                  migrateStorage: migrateImportedScoreStorage,
                  onDetailedLog: appendDetailedLog,
                  unresolvedFallbackSongs: remainingFallbackSongs,
                });

              const recovery = await recoverAndCleanupImportedScoreLibrary({
                appData: runtimeAppData,
                fileMetadata,
                onFailure: ({ error, songId }) => {
                  appendDetailedLog?.({
                    details: { error: String(error), songId },
                    level: "warn",
                    message: "Failed to recover managed imported score",
                    source: "imported-score-storage",
                  });
                },
                protectedSongIds,
                readSong: readImportedScoreSong,
                trust,
              });
              runtimeAppData = recovery.appData;

              if (recovery.recoveredSongIds.length > 0) {
                appendLog(
                  formatText(text.orphanedLocalScoresRecovered, {
                    count: recovery.recoveredSongIds.length,
                  }),
                );
              }

              runtimeAppData = {
                ...runtimeAppData,
                importedScoreStoragePath: currentStoragePath,
              };
              importedScoreStoragePathRef.current = currentStoragePath;
              shouldPersistStartup =
                shouldPersistStartup ||
                sourceVersion !== 3 ||
                persistedStoragePathBeforeStartup !== currentStoragePath ||
                Object.keys(remainingFallbackSongs).length !==
                  Object.keys(originalFallbackSongs).length ||
                recovery.recoveredSongIds.length > 0 ||
                recovery.removedSongIds.length > 0;

              if (recovery.removedSongIds.length > 0) {
                appendLog(
                  formatText(text.missingLocalScoresRemoved, {
                    count: recovery.removedSongIds.length,
                  }),
                );
              }
            }
          } catch (error) {
            if (!didRunLegacyFallbackMigration) {
              runtimeAppData = appData;
            }
            appendLog(text.missingLocalScoresScanFailed);
            appendDetailedLog?.({
              details: { error: String(error) },
              level: "warn",
              message: "Imported score startup scan failed",
              source: "imported-score-storage",
            });
          } finally {
            if (!isCancelled) {
              setIsImportedScoreReconciliationInProgress(false);
            }
          }
        } catch (error) {
          appendLog(text.missingLocalScoresScanFailed);
          appendDetailedLog?.({
            details: { error: String(error) },
            level: "warn",
            message: "Failed to resolve imported score storage directory",
            source: "imported-score-storage",
          });
        }

        if (isCancelled) {
          return;
        }

        if (shouldPersistStartup) {
          try {
            await saveAppData(runtimeAppData);
            explicitlySavedAppDataSnapshotRef.current =
              JSON.stringify(runtimeAppData);
          } catch (persistenceError) {
            canEnableNormalPersistence = false;
            const message = formatText(text.appDataSaveFailed, {
              error: String(persistenceError),
            });
            appendLog(message);
            showNotice?.(message);
          }
        }

        explicitlySavedAppDataSnapshotRef.current =
          JSON.stringify(runtimeAppData);

        startupLibrarySongIdsRef.current = new Set(
          runtimeAppData.library.librarySongs.map(({ id }) => id),
        );
        applyLoadedAlwaysOnTopPreference(
          runtimeAppData,
          applyAlwaysOnTop,
        );
        applyAccentColor(runtimeAppData.accentColor);
        applyUiScale(normalizeUiScale(runtimeAppData.uiScale));
        setLanguage(runtimeAppData.language);
        applyConfirmBeforeExit(runtimeAppData.confirmBeforeExit);
        applyKeyMapping(runtimeAppData.keyMapping);
        applyPlaybackSettings(runtimeAppData.playbackSettings);
        applyPlaybackShortcuts(runtimeAppData.playbackShortcuts);
        applyScoreLibrary(runtimeAppData.library);
        applyThemeMode(runtimeAppData.themeMode);
        applyExperimentalInputPreferences(
          runtimeAppData.experimentalInputPreferences,
        );
        applyLoadedV1ToV2UpgradePreferences(
          runtimeAppData,
          applyV1ToV2UpgradePreferences,
        );
        appendLog(text.appDataLoaded);
        setIsNormalPersistenceEnabled(canEnableNormalPersistence);
        setHasLoadedAppData(true);
      } catch (error) {
        if (!isCancelled) {
          appendLog(
            formatText(text.appDataLoadFailed, {
              error: String(error),
            }),
          );
          finishFailedAppDataLoad({
            applyAlwaysOnTop,
            reportLoaded: () => setHasLoadedAppData(true),
          });
        }
      }
    }

    void loadPersistedAppData();

    return () => {
      isCancelled = true;
    };
  }, []);

  function persistScheduledAppData() {
    savedLibraryOrderRevisionRef.current = libraryOrderRevision;
    const appData = buildCurrentPersistedAppData();
    const appDataSnapshot = JSON.stringify(appData);

    if (explicitlySavedAppDataSnapshotRef.current === appDataSnapshot) {
      explicitlySavedAppDataSnapshotRef.current = null;
      return Promise.resolve();
    }

    return saveAppData(appData).catch((error) => {
      appendLog(
        formatText(text.appDataSaveFailed, {
          error: String(error),
        }),
      );
    });
  }

  useEffect(() => {
    if (
      !canScheduleNormalAppDataPersistence({
        canSaveAppData,
        hasLoadedAppData,
        isNormalPersistenceEnabled,
      })
    ) {
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void persistScheduledAppData();
    }, getLibraryOrderSaveDelay(libraryOrderRevision, savedLibraryOrderRevisionRef.current));

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [
    accentColor,
    persistedAlwaysOnTop,
    canSaveAppData,
    confirmBeforeExit,
    experimentalInputMode,
    experimentalInputEnabled,
    hasLoadedAppData,
    isNormalPersistenceEnabled,
    isShuffleEnabled,
    keyMapping,
    language,
    librarySongs,
    librarySorting,
    libraryOrderRevision,
    likedSongs,
    migrationFallbackSongs,
    noteIntervalDelayMs,
    playbackMode,
    playbackShortcuts,
    playbackSpeed,
    previewAudio,
    playlists,
    selectedLibraryCategory,
    selectedPlaylistId,
    selectedSongIndex,
    selectedWindowHwnd,
    selectedWindowSnapshot,
    targetWindowCompatibilityProfile,
    targetWindowKeyHoldMs,
    targetWindowMessageMethod,
    themeMode,
    uiScale,
    validCollectionSongIds,
    v1ToV2UpgradePreferences,
  ]);

  return {
    hasLoadedAppData,
    isImportedScoreReconciliationInProgress,
    async flushPendingAppDataSave() {
      if (saveTimerRef.current === null) {
        return;
      }

      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      await persistScheduledAppData();
    },
    async saveConfirmBeforeExitPreference(nextConfirmBeforeExit: boolean) {
      if (
        !hasLoadedAppData ||
        !canSaveAppData ||
        !isNormalPersistenceEnabled
      ) {
        throw new Error("Application data is not ready to save.");
      }

      const appData = buildCurrentPersistedAppData(nextConfirmBeforeExit);
      await saveAppData(appData);
      explicitlySavedAppDataSnapshotRef.current = JSON.stringify(appData);
    },
  };
}
