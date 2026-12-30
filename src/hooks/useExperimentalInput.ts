import { useEffect, useMemo, useRef, useState } from "react";
import type { UiText } from "../i18n/uiText";
import type { ExperimentalInputPreferences } from "../types/appData";
import {
  defaultExperimentalInputEnabled,
  defaultExperimentalInputMode,
  defaultTargetWindowCompatibilityProfile,
  normalizeExperimentalInputPreferences,
  normalizeTargetWindowCompatibilityProfile,
  normalizeTargetWindowMessageMethod,
} from "../lib/experimentalInputPreferences";
import {
  bufferBackgroundPlaybackEvent,
  getBackgroundPlaybackEventRoute,
  takePendingBackgroundPlaybackEvents,
} from "../lib/backgroundPlaybackEvents";
import {
  isCurrentBackgroundHandoff,
  resolveBackgroundHandoffRollbackSongIndex,
} from "../lib/backgroundHandoffRollback";
import { resolveActivePlaybackSongIndex } from "../lib/activePlaybackSong";
import type { PreparedPlaybackPlanCacheKey } from "../lib/backgroundPlaybackPlanCache";
import { formatText } from "../lib/formatText";
import { getLibrarySongName } from "../lib/libraryCollections";
import {
  createManualStepHoldController,
  type ManualStepHoldSource,
} from "../lib/manualStepHoldController";
import { isPreparedPlaybackPlanUnavailableError } from "../lib/preparedPlaybackPlanErrors";
import { PreparationCancelledError } from "../lib/playbackPreparationScheduler";
import { decidePlaybackFinish } from "../lib/playbackFlow";
import {
  reportNaturalPlaybackCompletion,
  resolvePlaybackCompletionEligibility,
} from "../lib/playbackCounts";
import { prepareWarmPlaybackPlan } from "../lib/warmPlaybackPreparation";
import {
  connectionLifecycleKind,
  getInvalidTargetLifecycleDecision,
  getInvalidStartFailureDecision,
  isManualTargetSelectionLocked,
  isSkySnapshot,
  isSkyWindow,
  reconcileSkyWindow,
  resolveAvailableTargetWindowForPlayback,
  resolveManualTargetWindowHwnd,
  resolveUnboundSkyMonitorStatus,
  shouldLogLifecycleTransition,
  shouldApplyRestoredTargetSnapshot,
  shouldPreserveManuallyDetectedSky,
  shouldPreserveReconnectOwnership,
  shouldLogReplacementPlaybackStop,
  syncTargetSelectionRefs,
  upsertMonitoredSky,
} from "../lib/skyWindowLifecycle";
import {
  type PreviewPlaybackController,
  type PreviewPlaybackProgress,
} from "../lib/playbackScheduler";
import {
  findSkyWindow,
  getSkyWindowMonitorState,
  listenBackgroundPlaybackEvents,
  listenSkyWindowLifecycleEvents,
  listCandidateWindows,
  pauseAutomaticPlaybackForManualHandoff,
  pauseBackgroundPlayback,
  resumeBackgroundPlayback,
  seekBackgroundPlayback,
  startPreparedBackgroundPlayback,
  stopBackgroundPlayback,
  updateBackgroundPlaybackOptions,
  type BackgroundPlaybackEventPayload,
  type ManualPlaybackStepResponse,
  type SkyWindowMonitorSnapshot,
} from "../lib/tauriApi";
import type {
  CandidateWindow,
  ExperimentalInputMode,
  TargetWindowCompatibilityProfile,
  TargetWindowMessageMethod,
} from "../types/experimentalInput";
import type { KeyMapping } from "../types/keyMapping";
import type { LibrarySong, LibrarySongId } from "../types/library";
import type { PlaybackState } from "../types/playback";
import type { PlaybackQueueItem } from "../types/playbackQueue";
import type {
  NoteIntervalDelayMs,
  PlaybackMode,
  PlaybackSpeed,
} from "../types/playbackOptions";
import type { Song } from "../types/score";
import {
  FOREGROUND_KEY_HOLD_MS,
  useForegroundPlayback,
} from "./useForegroundPlayback";
import { useManualPlayback } from "./useManualPlayback";
import { usePlaybackPlanPreparation } from "./usePlaybackPlanPreparation";

type SelectedWindowSnapshot = NonNullable<
  ExperimentalInputPreferences
>["selectedWindowSnapshot"];

type UseExperimentalInputOptions = {
  advanceQueuePlayback: (queueItemId: string, previousSongId: LibrarySongId | null) => void;
  appendLog: (message: string) => void;
  currentSong: LibrarySong | null;
  currentPlaybackSongIndex: number | null;
  getPlaybackOrderNextSongIndex: (options: {
    currentSongIndex: number;
    isShuffleEnabled: boolean;
    playbackMode: PlaybackMode;
  }) => number | null;
  librarySongsRef: React.MutableRefObject<LibrarySong[]>;
  isShuffleEnabled: boolean;
  keyMapping: KeyMapping;
  getSongIdentityForPlayback: (songIndex: number) => string | null;
  noteIntervalDelayMs: NoteIntervalDelayMs;
  onPlaybackCompleted?: (songId: LibrarySongId) => void;
  playbackMode: PlaybackMode;
  playbackSpeed: PlaybackSpeed;
  peekNextQueueItemAfterCurrent: (currentSongIndex: number, songCount: number) => PlaybackQueueItem | null;
  resolveSongForPlayback: (songIndex: number) => Promise<Song | null>;
  resolveSongForWarmPreparation: (songIndex: number) => Promise<Song | null>;
  selectedSongIndex: number | null;
  setRequestedPlaybackSongIndex: (songIndex: number | null) => void;
  setSelectedSongIndex: (songIndex: number | null) => void;
  showNotice?: (message: string) => void;
  startQueuePlayback: (songIndex: number, previousSongIndex: number | null) => void;
  stopPreviewPlayback: () => void;
  text: UiText;
};

const defaultTargetWindowKeyHoldMs = 30;
const targetWindowKeyHoldMinMs = 10;
const targetWindowKeyHoldMaxMs = 200;

type BackgroundPlaybackContext = {
  completionEligible: boolean;
  sessionId: number;
  song: Song;
  songId: LibrarySongId | null;
};

type BackgroundHandoffTiming = {
  finish: (label: string) => void;
  mark: (label: string) => void;
};

export function useExperimentalInput({
  advanceQueuePlayback,
  appendLog,
  currentSong,
  currentPlaybackSongIndex,
  getPlaybackOrderNextSongIndex,
  getSongIdentityForPlayback,
  librarySongsRef,
  isShuffleEnabled,
  keyMapping,
  noteIntervalDelayMs,
  onPlaybackCompleted,
  playbackMode,
  playbackSpeed,
  peekNextQueueItemAfterCurrent,
  resolveSongForPlayback,
  resolveSongForWarmPreparation,
  selectedSongIndex,
  setRequestedPlaybackSongIndex,
  setSelectedSongIndex,
  showNotice,
  startQueuePlayback,
  stopPreviewPlayback,
  text,
}: UseExperimentalInputOptions) {
  const experimentalPlaybackControllerRef =
    useRef<PreviewPlaybackController | null>(null);
  const backgroundPlaybackContextRef =
    useRef<BackgroundPlaybackContext | null>(null);
  const pendingBackgroundEventsRef = useRef<
    Map<number, BackgroundPlaybackEventPayload[]>
  >(new Map());
  const activeBackgroundSessionIdRef = useRef<number | null>(null);
  const completedBackgroundSessionIdsRef = useRef(new Set<number>());
  const backgroundHandoffTokenRef = useRef(0);
  const isBackgroundHandoffPendingRef = useRef(false);
  const playbackOwnershipTransitionRef = useRef(false);
  const playbackOwnershipTransitionTokenRef = useRef(0);
  const backgroundPlaybackEventHandlerRef = useRef<
    (payload: BackgroundPlaybackEventPayload) => void
  >(() => {});
  const hasAutoRefreshedRestoredWindowRef = useRef(false);
  const isShuffleEnabledRef = useRef(isShuffleEnabled);
  const noteIntervalDelayMsRef = useRef(noteIntervalDelayMs);
  const playbackModeRef = useRef<PlaybackMode>(playbackMode);
  const playbackSpeedRef = useRef(playbackSpeed);
  const manualStepActionRef = useRef<
    () => Promise<ManualPlaybackStepResponse | null>
  >(async () => null);
  const manualStepHoldControllerRef = useRef<
    ReturnType<typeof createManualStepHoldController> | null
  >(null);
  if (manualStepHoldControllerRef.current === null) {
    manualStepHoldControllerRef.current = createManualStepHoldController({
      getPlaybackSpeed: () => playbackSpeedRef.current,
      onStep: () => manualStepActionRef.current(),
      scheduler: {
        clearTimeout: (timerId) => window.clearTimeout(timerId),
        setTimeout: (callback, delayMs) => window.setTimeout(callback, delayMs),
      },
    });
  }
  useEffect(
    () => () => manualStepHoldControllerRef.current?.cancel(),
    [],
  );
  const targetWindowMessageMethodRef =
    useRef<TargetWindowMessageMethod>("post-message");
  const targetWindowCompatibilityProfileRef =
    useRef<TargetWindowCompatibilityProfile>(
      defaultTargetWindowCompatibilityProfile,
    );
  const targetWindowKeyHoldMsRef = useRef(defaultTargetWindowKeyHoldMs);
  const selectedWindowHwndRef = useRef<string | null>(null);
  const selectedWindowSnapshotRef = useRef<SelectedWindowSnapshot>(undefined);
  const experimentalInputEnabledRef = useRef(defaultExperimentalInputEnabled);
  const experimentalInputModeRef = useRef<ExperimentalInputMode>(defaultExperimentalInputMode);
  const monitorSnapshotRef = useRef<SkyWindowMonitorSnapshot>({ revision: 0, window: null });
  const appliedMonitorRevisionRef = useRef(0);
  const preferencesAppliedRef = useRef(false);
  const monitorHandlerRef = useRef<(snapshot: SkyWindowMonitorSnapshot) => void>(() => {});
  const candidateWindowsRef = useRef<CandidateWindow[]>([]);
  const awaitingSkyReconnectRef = useRef(false);
  const skyDisconnectLoggedRef = useRef(false);
  const skyPlaybackStopLoggedRef = useRef(false);
  const manualDetectedSkyRevisionRef = useRef<number | null>(null);
  const skyReconnectRevisionRef = useRef<number | null>(null);
  const [candidateWindows, setCandidateWindows] = useState<CandidateWindow[]>(
    [],
  );
  const [selectedWindowHwnd, setSelectedWindowHwnd] = useState<string | null>(
    null,
  );
  const [selectedWindowSnapshot, setSelectedWindowSnapshot] =
    useState<SelectedWindowSnapshot>(undefined);
  const [experimentalInputEnabled, setExperimentalInputEnabled] =
    useState(defaultExperimentalInputEnabled);
  const [experimentalInputMode, setExperimentalInputMode] =
    useState<ExperimentalInputMode>(defaultExperimentalInputMode);
  const [targetWindowMessageMethod, setTargetWindowMessageMethod] =
    useState<TargetWindowMessageMethod>("post-message");
  const [
    targetWindowCompatibilityProfile,
    setTargetWindowCompatibilityProfile,
  ] = useState<TargetWindowCompatibilityProfile>(
    defaultTargetWindowCompatibilityProfile,
  );
  const [targetWindowKeyHoldMs, setTargetWindowKeyHoldMs] = useState(
    defaultTargetWindowKeyHoldMs,
  );
  const [isRefreshingWindows, setIsRefreshingWindows] = useState(false);
  const [isDetectingSkyWindow, setIsDetectingSkyWindow] = useState(false);
  const [
    isStartingExperimentalPlayback,
    setIsStartingExperimentalPlayback,
  ] = useState(false);
  const [
    isBackgroundHandoffPending,
    setIsBackgroundHandoffPending,
  ] = useState(false);
  const [
    isPlaybackOwnershipTransitionPending,
    setIsPlaybackOwnershipTransitionPending,
  ] = useState(false);
  const [experimentalPlaybackState, setExperimentalPlaybackState] =
    useState<PlaybackState>("idle");
  const [experimentalPlaybackProgress, setExperimentalPlaybackProgress] =
    useState<PreviewPlaybackProgress>({
      currentMs: 0,
      percent: 0,
      totalMs: 0,
    });
  const [lastError, setLastError] = useState<string | null>(null);
  const [skyMonitorStatus, setSkyMonitorStatus] = useState<"inactive" | "waiting" | "connected" | "reconnecting" | "manual-target">("inactive");
  const { getOrPreparePlaybackPlan, invalidatePlaybackPlan } =
    usePlaybackPlanPreparation({
      getSongIdentityForPlayback,
      keyMapping,
      resolveSongForPlayback,
    });
  const manualPlayback = useManualPlayback({
    appendLog,
    currentSongId: currentSong?.id ?? null,
    experimentalInputEnabled,
    foregroundKeyHoldMs: FOREGROUND_KEY_HOLD_MS,
    getOrPreparePlaybackPlan,
    invalidatePlaybackPlan,
    isSongAvailable: (songId) =>
      librarySongsRef.current.some((song) => song.id === songId),
    onLifecycleInvalidated: () =>
      manualStepHoldControllerRef.current?.cancel(),
    onPlaybackCompleted,
    outputMode:
      experimentalInputMode === "foreground" ? "foreground" : "target-window",
    showNotice,
    targetWindowCompatibilityProfile,
    targetWindowHwnd: selectedWindowHwnd,
    targetWindowKeyHoldMs,
    text,
  });

  const selectedWindow = useMemo(
    () =>
      candidateWindows.find((window) => window.hwnd === selectedWindowHwnd) ??
      null,
    [candidateWindows, selectedWindowHwnd],
  );
  const canAttemptExperimentalPlayback =
    experimentalInputEnabled &&
    experimentalInputMode === "target-window-message" &&
    currentSong !== null &&
    !isStartingExperimentalPlayback &&
    experimentalPlaybackState !== "playing" &&
    experimentalPlaybackState !== "paused";
  const canStartExperimentalPlayback =
    canAttemptExperimentalPlayback &&
    selectedWindowHwnd !== null;
  const canStopExperimentalPlayback =
    isStartingExperimentalPlayback ||
    experimentalPlaybackState === "playing" ||
    experimentalPlaybackState === "paused";
  const foregroundPlayback = useForegroundPlayback({
    advanceQueuePlayback,
    appendLog,
    currentSong,
    experimentalInputEnabled,
    getPlaybackOrderNextSongIndex,
    librarySongsRef,
    isShuffleEnabled,
    noteIntervalDelayMs,
    onBeforeStart: () => {
      manualPlayback.resetForAutomaticStart();
      stopPreviewPlayback();
      stopExperimentalPlayback({ logStopped: false });
    },
    onPlaybackCompleted,
    playbackMode,
    playbackSpeed,
    resolveSongForPlayback,
    resolveSongForWarmPreparation,
    getOrPreparePlaybackPlan,
    invalidatePlaybackPlan,
    selectedSongIndex,
    setSelectedSongIndex,
    startQueuePlayback,
    text,
    peekNextQueueItemAfterCurrent,
  });
  const hasUnsafePlaybackTransition =
    isStartingExperimentalPlayback ||
    isBackgroundHandoffPending ||
    foregroundPlayback.isForegroundStartPending ||
    isPlaybackOwnershipTransitionPending;
  const canStepManualPlayback =
    experimentalInputEnabled &&
    currentSong !== null &&
    selectedSongIndex !== null &&
    manualPlayback.state !== "starting" &&
    manualPlayback.state !== "tail" &&
    !hasUnsafePlaybackTransition;

  async function runPlaybackOwnershipTransition<T>(
    task: (token: number) => Promise<T>,
    busyResult: T,
  ): Promise<T> {
    if (playbackOwnershipTransitionRef.current) return busyResult;
    const token = playbackOwnershipTransitionTokenRef.current + 1;
    playbackOwnershipTransitionTokenRef.current = token;
    playbackOwnershipTransitionRef.current = true;
    setIsPlaybackOwnershipTransitionPending(true);
    try {
      return await task(token);
    } finally {
      if (playbackOwnershipTransitionTokenRef.current === token) {
        playbackOwnershipTransitionRef.current = false;
        setIsPlaybackOwnershipTransitionPending(false);
      }
    }
  }

  function isCurrentPlaybackOwnershipTransition(token: number) {
    return playbackOwnershipTransitionTokenRef.current === token;
  }

  function cancelPlaybackOwnershipTransition() {
    playbackOwnershipTransitionTokenRef.current += 1;
    playbackOwnershipTransitionRef.current = false;
    setIsPlaybackOwnershipTransitionPending(false);
  }

  function isManualPlaybackCurrentlyEngaged() {
    const state = manualPlayback.getState();
    return state === "starting" || state === "active" || state === "tail";
  }

  async function handleStepManualPlayback() {
    if (playbackOwnershipTransitionRef.current || !canStepManualPlayback) {
      return null;
    }

    if (
      manualPlayback.getState() === "active" &&
      currentSong !== null &&
      selectedSongIndex !== null
    ) {
      setRequestedPlaybackSongIndex(selectedSongIndex);
      return manualPlayback.handleStep({
        songId: currentSong.id,
        songIndex: selectedSongIndex,
        songName: getLibrarySongName(currentSong),
        targetWindowHwnd: selectedWindowHwndRef.current ?? undefined,
      });
    }

    return runPlaybackOwnershipTransition(async (transitionToken) => {
      if (currentSong === null || selectedSongIndex === null) return null;

      const targetWindowHwnd =
        experimentalInputModeRef.current === "target-window-message"
          ? resolveManualTargetWindowHwnd(
              await ensureTargetWindowAvailableForPlayback(),
            )
          : undefined;
      if (!isCurrentPlaybackOwnershipTransition(transitionToken)) return null;
      if (
        experimentalInputModeRef.current === "target-window-message" &&
        targetWindowHwnd === null
      ) {
        logMissingTargetWindow();
        return null;
      }

      let startGroupIndex: number | undefined;
      let startCompletionEligible: boolean | undefined;
      let handedOffSessionId: number | null = null;
      if (
        experimentalInputModeRef.current === "target-window-message" &&
        activeBackgroundSessionIdRef.current !== null &&
        (experimentalPlaybackState === "playing" ||
          experimentalPlaybackState === "paused")
      ) {
        const completionEligible =
          backgroundPlaybackContextRef.current?.completionEligible ?? false;
        const cursor = await handoffTargetAutomaticToManual();
        if (!isCurrentPlaybackOwnershipTransition(transitionToken)) {
          if (cursor !== null) {
            await stopBackgroundPlayback(cursor.sessionId).catch(() => {});
          }
          return null;
        }
        if (cursor === null) {
          return null;
        }
        if (cursor.nextGroupIndex >= cursor.groupCount) {
          await stopBackgroundPlayback(cursor.sessionId).catch(() => {});
          return null;
        }
        startGroupIndex = cursor.nextGroupIndex;
        startCompletionEligible = completionEligible;
        handedOffSessionId = cursor.sessionId;
      } else if (
        experimentalInputModeRef.current === "foreground" &&
        foregroundPlayback.isForegroundPlaybackActive
      ) {
        const completionEligible = foregroundPlayback.getCompletionEligibility();
        const wasRunning =
          foregroundPlayback.foregroundPlaybackState === "playing" ||
          foregroundPlayback.foregroundPlaybackState === "paused";
        const cursor = await foregroundPlayback.handoffAutomaticToManual();
        if (!isCurrentPlaybackOwnershipTransition(transitionToken)) {
          if (cursor !== null) {
            await stopBackgroundPlayback(cursor.sessionId).catch(() => {});
          }
          return null;
        }
        if (wasRunning) {
          if (cursor === null) {
            return null;
          }
          if (cursor.nextGroupIndex >= cursor.groupCount) {
            await stopBackgroundPlayback(cursor.sessionId).catch(() => {});
            return null;
          }
          startGroupIndex = cursor.nextGroupIndex;
          startCompletionEligible = completionEligible;
          handedOffSessionId = cursor.sessionId;
        }
      }

      stopPreviewPlayback();
      setRequestedPlaybackSongIndex(selectedSongIndex);
      const stepResponse = await manualPlayback.handleStep({
        songId: currentSong.id,
        songIndex: selectedSongIndex,
        songName: getLibrarySongName(currentSong),
        completionEligible: startCompletionEligible,
        startGroupIndex,
        targetWindowHwnd: targetWindowHwnd ?? undefined,
      });
      if (!isCurrentPlaybackOwnershipTransition(transitionToken)) {
        manualPlayback.resetForLifecycleChange();
        return null;
      }
      if (stepResponse === null && handedOffSessionId !== null) {
        await stopBackgroundPlayback(handedOffSessionId).catch(() => {});
      }
      return stepResponse;
    }, null);
  }

  manualStepActionRef.current = handleStepManualPlayback;

  function beginManualStepHold(source: ManualStepHoldSource) {
    return manualStepHoldControllerRef.current?.begin(source) ?? false;
  }

  function endManualStepHold(source: ManualStepHoldSource) {
    return manualStepHoldControllerRef.current?.end(source) ?? false;
  }

  function cancelManualStepHold() {
    manualStepHoldControllerRef.current?.cancel();
  }

  async function handleStartForegroundPlayback() {
    cancelManualStepHold();
    return runPlaybackOwnershipTransition(async (transitionToken) => {
      if (isManualPlaybackCurrentlyEngaged() && selectedSongIndex !== null) {
        const completionEligible = manualPlayback.getCompletionEligibility();
        const nextGroupIndex = await manualPlayback.stopForAutomaticHandoff();
        if (!isCurrentPlaybackOwnershipTransition(transitionToken)) return false;
        if (nextGroupIndex !== null) {
          return foregroundPlayback.handleStartForegroundPlaybackFromGroup(
            selectedSongIndex,
            nextGroupIndex,
            completionEligible,
          );
        }
      }
      manualPlayback.resetForAutomaticStart();
      return foregroundPlayback.handleStartForegroundPlayback();
    }, false);
  }

  async function handlePlayForegroundSong(songIndex: number) {
    cancelManualStepHold();
    manualPlayback.resetForAutomaticStart();
    return foregroundPlayback.handlePlayForegroundSong(songIndex);
  }

  backgroundPlaybackEventHandlerRef.current = handleBackgroundPlaybackEvent;
  monitorHandlerRef.current = applySkyMonitorSnapshot;

  useEffect(() => {
    let unlisten: (() => void) | null = null;

    void listenBackgroundPlaybackEvents((event) => {
      backgroundPlaybackEventHandlerRef.current(event.payload);
    }).then((nextUnlisten) => {
      unlisten = nextUnlisten;
    });

    return () => {
      unlisten?.();
      stopExperimentalPlayback({ logStopped: false });
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | null = null;
    async function initializeSkyMonitorSubscription() {
      try {
        const nextUnlisten = await listenSkyWindowLifecycleEvents((event) => monitorHandlerRef.current(event.payload));
        if (disposed) { nextUnlisten(); return; }
        unlisten = nextUnlisten;
        try {
          const snapshot = await getSkyWindowMonitorState();
          if (!disposed) monitorHandlerRef.current(snapshot);
        } catch { /* The registered listener remains active. */ }
      } catch { /* Monitoring is best-effort; avoid an unhandled rejection. */ }
    }
    void initializeSkyMonitorSubscription();
    return () => { disposed = true; unlisten?.(); };
  }, []);

  function updateTargetSelection(hwnd: string | null, snapshot: SelectedWindowSnapshot) {
    syncTargetSelectionRefs(
      { hwnd: selectedWindowHwndRef, snapshot: selectedWindowSnapshotRef },
      hwnd,
      snapshot,
    );
    setSelectedWindowHwnd(hwnd);
    setSelectedWindowSnapshot(snapshot);
  }

  function updateTargetSnapshot(snapshot: SelectedWindowSnapshot) {
    selectedWindowSnapshotRef.current = snapshot;
    setSelectedWindowSnapshot(snapshot);
  }

  function clearTargetSelection() { updateTargetSelection(null, undefined); }

  function handleInvalidTargetSelection(hadTargetPlayback: boolean) {
    const lifecycleDecision = getInvalidTargetLifecycleDecision({
      candidateWindows: candidateWindowsRef.current,
      disconnectAlreadyLogged: skyDisconnectLoggedRef.current,
      hadTargetPlayback,
      playbackStopAlreadyLogged: skyPlaybackStopLoggedRef.current,
      selectedWindowHwnd: selectedWindowHwndRef.current,
      selectedWindowSnapshot: selectedWindowSnapshotRef.current,
    });
    clearTargetSelection();
    cancelPlaybackOwnershipTransition();
    if (manualPlayback.getIsTargetWindowEngaged()) {
      manualPlayback.resetForLifecycleChange();
    }
    manualDetectedSkyRevisionRef.current = null;
    if (!lifecycleDecision.enterReconnecting) {
      awaitingSkyReconnectRef.current = false;
      setSkyMonitorStatus(
        experimentalInputEnabledRef.current &&
          experimentalInputModeRef.current === "target-window-message"
          ? "waiting"
          : "inactive",
      );
      return false;
    }

    awaitingSkyReconnectRef.current = true;
    skyReconnectRevisionRef.current = monitorSnapshotRef.current.revision;
    setSkyMonitorStatus("reconnecting");
    if (lifecycleDecision.logDisconnect) {
      appendLog(text.logs.experimentalSkyWindowDisconnected);
      skyDisconnectLoggedRef.current = true;
    }
    if (lifecycleDecision.logPlaybackStop) {
      appendLog(text.logs.experimentalPlaybackStoppedBecauseSkyClosed);
      skyPlaybackStopLoggedRef.current = true;
    }
    return true;
  }

  function isTargetSelectionLocked() {
    return isManualTargetSelectionLocked({
      activeSessionId: activeBackgroundSessionIdRef.current,
      isHandoffPending:
        isBackgroundHandoffPendingRef.current ||
        (experimentalInputModeRef.current === "target-window-message" &&
          playbackOwnershipTransitionRef.current),
      isManualTargetEngaged: manualPlayback.getIsTargetWindowEngaged(),
    });
  }

  function updateCandidateWindows(
    update: CandidateWindow[] | ((current: CandidateWindow[]) => CandidateWindow[]),
  ) {
    const next = typeof update === "function" ? update(candidateWindowsRef.current) : update;
    candidateWindowsRef.current = next;
    setCandidateWindows(next);
    return next;
  }

  function applySkyMonitorSnapshot(snapshot: SkyWindowMonitorSnapshot) {
    if (snapshot.revision < monitorSnapshotRef.current.revision) return;
    monitorSnapshotRef.current = snapshot;
    if (!preferencesAppliedRef.current) return;
    if (
      shouldPreserveReconnectOwnership({
        awaitingReconnect: awaitingSkyReconnectRef.current,
        reconnectRevision: skyReconnectRevisionRef.current,
        snapshotRevision: snapshot.revision,
      })
    ) {
      setSkyMonitorStatus("reconnecting");
      return;
    }
    if (
      shouldPreserveManuallyDetectedSky({
        manualDetectionRevision: manualDetectedSkyRevisionRef.current,
        monitor: snapshot,
      })
    ) {
      appliedMonitorRevisionRef.current = Math.max(
        appliedMonitorRevisionRef.current,
        snapshot.revision,
      );
      setSkyMonitorStatus("connected");
      return;
    }
    if (
      manualDetectedSkyRevisionRef.current !== null &&
      snapshot.revision > manualDetectedSkyRevisionRef.current
    ) {
      manualDetectedSkyRevisionRef.current = null;
    }
    const decision = reconcileSkyWindow({
      appliedRevision: appliedMonitorRevisionRef.current,
      candidateWindows: candidateWindowsRef.current,
      experimentalInputEnabled: experimentalInputEnabledRef.current,
      experimentalInputMode: experimentalInputModeRef.current,
      monitor: snapshot,
      selectedWindowHwnd: selectedWindowHwndRef.current,
      selectedWindowSnapshot: selectedWindowSnapshotRef.current,
    });
    if (decision.ignored) return;
    const previousRevision = appliedMonitorRevisionRef.current;
    appliedMonitorRevisionRef.current = snapshot.revision;
    updateCandidateWindows(decision.candidateWindows);
    const hadTargetPlayback =
      activeBackgroundSessionIdRef.current !== null ||
      isBackgroundHandoffPendingRef.current ||
      (experimentalInputModeRef.current === "target-window-message" &&
        playbackOwnershipTransitionRef.current) ||
      manualPlayback.getIsTargetWindowEngaged();
    if (decision.stopTargetPlayback) {
      cancelPlaybackOwnershipTransition();
      stopExperimentalPlayback({ logStopped: false });
    }
    if (
      decision.stopTargetPlayback &&
      manualPlayback.getIsTargetWindowEngaged()
    ) {
      manualPlayback.resetForLifecycleChange();
    }
    if (
      decision.bindWindow !== null &&
      shouldLogReplacementPlaybackStop({
        hadTargetPlayback,
        playbackStopAlreadyLogged: skyPlaybackStopLoggedRef.current,
        stopTargetPlayback: decision.stopTargetPlayback,
      })
    ) {
      appendLog(text.logs.experimentalPlaybackStoppedBecauseSkyClosed);
      skyPlaybackStopLoggedRef.current = true;
    }
    if (decision.clear) {
      clearTargetSelection();
      awaitingSkyReconnectRef.current = true;
      skyReconnectRevisionRef.current = snapshot.revision;
      setSkyMonitorStatus("reconnecting");
      if (
        shouldLogLifecycleTransition(snapshot.revision, previousRevision) &&
        !skyDisconnectLoggedRef.current
      ) {
        appendLog(text.logs.experimentalSkyWindowDisconnected);
        skyDisconnectLoggedRef.current = true;
      }
      if (hadTargetPlayback && !skyPlaybackStopLoggedRef.current) {
        appendLog(text.logs.experimentalPlaybackStoppedBecauseSkyClosed);
        skyPlaybackStopLoggedRef.current = true;
      }
    } else if (decision.bindWindow) {
      const isReconnect =
        awaitingSkyReconnectRef.current ||
        (decision.stopTargetPlayback &&
          isSkySnapshot(selectedWindowSnapshotRef.current));
      updateTargetSelection(decision.bindWindow.hwnd, candidateWindowToSnapshot(decision.bindWindow));
      awaitingSkyReconnectRef.current = false;
      skyReconnectRevisionRef.current = null;
      setSkyMonitorStatus("connected");
      if (shouldLogLifecycleTransition(snapshot.revision, previousRevision)) {
        appendLog(connectionLifecycleKind(isReconnect) === "reconnected" ? text.logs.experimentalSkyWindowReconnected : text.logs.experimentalSkyWindowConnected);
      }
      skyDisconnectLoggedRef.current = false;
      skyPlaybackStopLoggedRef.current = false;
    } else if (selectedWindowHwndRef.current !== null && !isSkySnapshot(selectedWindowSnapshotRef.current)) { awaitingSkyReconnectRef.current = false; setSkyMonitorStatus("manual-target"); }
    else setSkyMonitorStatus(resolveUnboundSkyMonitorStatus({
      awaitingReconnect: awaitingSkyReconnectRef.current,
      experimentalInputEnabled: experimentalInputEnabledRef.current,
      experimentalInputMode: experimentalInputModeRef.current,
    }));
  }

  useEffect(() => {
    isShuffleEnabledRef.current = isShuffleEnabled;
  }, [isShuffleEnabled]);

  useEffect(() => {
    playbackModeRef.current = playbackMode;
  }, [playbackMode]);

  useEffect(() => {
    noteIntervalDelayMsRef.current = noteIntervalDelayMs;
    experimentalPlaybackControllerRef.current?.updateOptions({
      noteIntervalDelayMs,
      playbackSpeed: playbackSpeedRef.current,
    });
  }, [noteIntervalDelayMs]);

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
    experimentalPlaybackControllerRef.current?.updateOptions({
      noteIntervalDelayMs: noteIntervalDelayMsRef.current,
      playbackSpeed,
    });
  }, [playbackSpeed]);

  async function handleRefreshWindows() {
    setIsRefreshingWindows(true);
    setLastError(null);

    try {
      const windows = await listCandidateWindows();
      const currentWindows = updateCandidateWindows(upsertMonitoredSky(windows, monitorSnapshotRef.current.window));
      const refreshedSelectedWindow = currentWindows.find(
        (window) => window.hwnd === selectedWindowHwndRef.current,
      );

      if (refreshedSelectedWindow) {
        updateTargetSnapshot(candidateWindowToSnapshot(refreshedSelectedWindow));
      } else if (selectedWindowHwndRef.current !== null) {
        appendLog(
          formatText(text.logs.experimentalRestoredTargetWindowMissing, {
            target: getTargetLabelFromSnapshot(
              selectedWindowSnapshotRef.current,
              selectedWindowHwndRef.current,
            ),
          }),
        );
      }
      appendLog(
        formatText(text.logs.experimentalWindowListRefreshed, {
          count: currentWindows.length,
        }),
      );
    } catch (error) {
      const errorMessage = String(error);
      setLastError(errorMessage);
      appendLog(
        formatText(text.logs.experimentalWindowListFailed, {
          error: errorMessage,
        }),
      );
    } finally {
      setIsRefreshingWindows(false);
    }
  }

  async function handleDetectSkyWindow() {
    if (isTargetSelectionLocked()) return;
    setIsDetectingSkyWindow(true);
    setLastError(null);

    try {
      const skyWindow = await findSkyWindow();

      if (isTargetSelectionLocked()) return;

      if (skyWindow === null) {
        appendLog(text.logs.experimentalSkyWindowNotFound);
        return;
      }

      updateCandidateWindows((currentWindows) => upsertMonitoredSky(currentWindows, skyWindow));
      updateTargetSelection(skyWindow.hwnd, candidateWindowToSnapshot(skyWindow));
      awaitingSkyReconnectRef.current = false;
      skyReconnectRevisionRef.current = null;
      skyDisconnectLoggedRef.current = false;
      skyPlaybackStopLoggedRef.current = false;
      manualDetectedSkyRevisionRef.current = monitorSnapshotRef.current.revision;
      setSkyMonitorStatus("connected");
      appendLog(
        formatText(text.logs.experimentalSkyWindowDetected, {
          title: skyWindow.title || skyWindow.class_name,
        }),
      );
    } catch (error) {
      const errorMessage = String(error);
      setLastError(errorMessage);
      appendLog(
        formatText(text.logs.experimentalSkyWindowFailed, {
          error: errorMessage,
        }),
      );
    } finally {
      setIsDetectingSkyWindow(false);
    }
  }

  async function ensureTargetWindowAvailableForPlayback() {
    if (
      !experimentalInputEnabledRef.current ||
      experimentalInputModeRef.current !== "target-window-message"
    ) {
      return null;
    }

    if (selectedWindowHwndRef.current === null || isSkySnapshot(selectedWindowSnapshotRef.current)) {
      applySkyMonitorSnapshot(monitorSnapshotRef.current);
      if (selectedWindowHwndRef.current !== null) {
        return selectedWindowHwndRef.current;
      }
    }

    setLastError(null);

    try {
      const windows = await listCandidateWindows();
      const availableWindows = upsertMonitoredSky(
        windows,
        monitorSnapshotRef.current.window,
      );
      updateCandidateWindows(availableWindows);

      const refreshedSelectedWindow = resolveAvailableTargetWindowForPlayback({
        candidateWindows: availableWindows,
        selectedWindowHwnd: selectedWindowHwndRef.current,
      });

      if (refreshedSelectedWindow) {
        if (selectedWindowHwndRef.current === null) {
          updateTargetSelection(
            refreshedSelectedWindow.hwnd,
            candidateWindowToSnapshot(refreshedSelectedWindow),
          );
        } else {
          updateTargetSnapshot(candidateWindowToSnapshot(refreshedSelectedWindow));
        }
        return refreshedSelectedWindow.hwnd;
      }

      appendLog(text.logs.experimentalSavedTargetWindowUnavailable);
      showNotice?.(text.logs.experimentalSavedTargetWindowUnavailableShort);
      clearTargetSelection();
      return null;
    } catch (error) {
      const errorMessage = String(error instanceof Error ? error.message : error);
      const message = formatText(text.logs.experimentalWindowListFailed, {
        error: errorMessage,
      });

      setLastError(errorMessage);
      appendLog(message);
      showNotice?.(message);
      return null;
    }
  }

  function handleExperimentalInputEnabledChange(enabled: boolean) {
    if (!enabled) {
      cancelManualStepHold();
      cancelPlaybackOwnershipTransition();
      manualPlayback.resetForLifecycleChange();
      stopExperimentalPlayback({ logStopped: false });
      foregroundPlayback.handleStopForegroundPlayback();
    }

    experimentalInputEnabledRef.current = enabled;
    setExperimentalInputEnabled(enabled);
    queueMicrotask(() => applySkyMonitorSnapshot(monitorSnapshotRef.current));
    appendLog(
      enabled
        ? text.logs.experimentalInputEnabled
        : text.logs.experimentalInputDisabled,
    );
  }

  function handleExperimentalInputModeChange(mode: ExperimentalInputMode) {
    if (mode === experimentalInputMode) {
      return;
    }

    cancelManualStepHold();
    cancelPlaybackOwnershipTransition();

    stopExperimentalPlayback({ logStopped: false });
    foregroundPlayback.handleStopForegroundPlayback();
    manualPlayback.resetForLifecycleChange();

    if (mode === "target-window-message") {
      const normalizedProfile = normalizeTargetWindowCompatibilityProfile(
        targetWindowCompatibilityProfileRef.current,
      );

      targetWindowMessageMethodRef.current = "post-message";
      targetWindowCompatibilityProfileRef.current = normalizedProfile;
      setTargetWindowMessageMethod("post-message");
      setTargetWindowCompatibilityProfile(normalizedProfile);
    }

    experimentalInputModeRef.current = mode;
    setExperimentalInputMode(mode);
    queueMicrotask(() => applySkyMonitorSnapshot(monitorSnapshotRef.current));
    appendLog(
      formatText(text.logs.experimentalInputModeSelected, {
        mode:
          mode === "foreground"
            ? text.settings.experimentalForegroundMode
            : text.settings.experimentalTargetWindowMode,
      }),
    );
  }

  function stopExperimentalPlayback({
    logStopped,
  }: {
    logStopped: boolean;
  }) {
    const sessionId = activeBackgroundSessionIdRef.current;
    backgroundHandoffTokenRef.current += 1;
    isBackgroundHandoffPendingRef.current = false;
    pendingBackgroundEventsRef.current.clear();
    activeBackgroundSessionIdRef.current = null;
    setIsStartingExperimentalPlayback(false);
    setIsBackgroundHandoffPending(false);
    experimentalPlaybackControllerRef.current = null;
    backgroundPlaybackContextRef.current = null;
    setExperimentalPlaybackState("idle");
    setExperimentalPlaybackProgress({
      currentMs: 0,
      percent: 0,
      totalMs: 0,
    });

    if (sessionId !== null) {
      void stopBackgroundPlayback(sessionId);
    }

    if (logStopped) {
      appendLog(text.logs.experimentalPlaybackStopped);
    }
  }

  async function handoffTargetAutomaticToManual() {
    const sessionId = activeBackgroundSessionIdRef.current;
    if (sessionId === null) return null;
    const cursor = await pauseAutomaticPlaybackForManualHandoff(sessionId);
    if (activeBackgroundSessionIdRef.current !== sessionId) return null;

    activeBackgroundSessionIdRef.current = null;
    experimentalPlaybackControllerRef.current = null;
    backgroundPlaybackContextRef.current = null;
    pendingBackgroundEventsRef.current.clear();
    setExperimentalPlaybackState("idle");
    return cursor;
  }

  function handleStopExperimentalPlayback() {
    if (!canStopExperimentalPlayback) {
      return;
    }

    stopExperimentalPlayback({ logStopped: true });
  }

  function handleStopAllRealPlayback() {
    cancelManualStepHold();
    cancelPlaybackOwnershipTransition();
    if (
      manualPlayback.getState() === "starting" ||
      manualPlayback.getState() === "active" ||
      manualPlayback.getState() === "tail"
    ) {
      manualPlayback.stop();
    } else {
      manualPlayback.resetForLifecycleChange();
    }
    stopExperimentalPlayback({ logStopped: false });
    foregroundPlayback.handleStopForegroundPlayback();
    stopPreviewPlayback();
  }

  function handleTargetWindowCompatibilityProfileChange(
    profile: TargetWindowCompatibilityProfile,
  ) {
    const normalizedProfile = normalizeTargetWindowCompatibilityProfile(profile);

    if (normalizedProfile === targetWindowCompatibilityProfileRef.current) {
      return;
    }

    targetWindowCompatibilityProfileRef.current = normalizedProfile;
    setTargetWindowCompatibilityProfile(normalizedProfile);
    appendLog(
      formatText(text.logs.experimentalTargetWindowProfileSelected, {
        profile:
          text.settings.experimentalTargetWindowCompatibilityProfiles[
            normalizedProfile
          ],
      }),
    );
  }

  function handleSelectedWindowChange(hwnd: string) {
    if (isTargetSelectionLocked()) return;
    const candidateWindow = candidateWindowsRef.current.find(
      (window) => window.hwnd === hwnd,
    );

    updateTargetSelection(hwnd,
      candidateWindow
        ? candidateWindowToSnapshot(candidateWindow)
        : hwnd === selectedWindowHwndRef.current
          ? selectedWindowSnapshotRef.current
          : undefined,
    );
    awaitingSkyReconnectRef.current = false;
    skyReconnectRevisionRef.current = null;
    manualDetectedSkyRevisionRef.current = null;
    skyDisconnectLoggedRef.current = false;
    skyPlaybackStopLoggedRef.current = false;
    setSkyMonitorStatus(isSkyWindow(candidateWindow) ? "connected" : "manual-target");
  }

  function applyExperimentalInputPreferences(
    preferences:
      | {
          experimentalInputEnabled: boolean;
          experimentalInputMode: ExperimentalInputMode;
          selectedWindowHwnd: string | null;
          selectedWindowSnapshot?: SelectedWindowSnapshot;
          targetWindowCompatibilityProfile: TargetWindowCompatibilityProfile;
          targetWindowKeyHoldMs: number;
          targetWindowMessageMethod: TargetWindowMessageMethod;
        }
      | undefined,
  ) {
    manualDetectedSkyRevisionRef.current = null;
    awaitingSkyReconnectRef.current = false;
    skyReconnectRevisionRef.current = null;
    skyDisconnectLoggedRef.current = false;
    skyPlaybackStopLoggedRef.current = false;
    if (!preferences) {
      preferencesAppliedRef.current = true;
      experimentalInputEnabledRef.current = defaultExperimentalInputEnabled;
      experimentalInputModeRef.current = defaultExperimentalInputMode;
      setExperimentalInputEnabled(defaultExperimentalInputEnabled);
      clearTargetSelection();
      queueMicrotask(() => applySkyMonitorSnapshot(monitorSnapshotRef.current));
      return;
    }

    const normalizedPreferences =
      normalizeExperimentalInputPreferences(preferences);

    const clampedKeyHoldMs = clampTargetWindowKeyHoldMs(
      normalizedPreferences.targetWindowKeyHoldMs,
    );

    targetWindowMessageMethodRef.current =
      normalizedPreferences.targetWindowMessageMethod;
    targetWindowCompatibilityProfileRef.current =
      normalizedPreferences.targetWindowCompatibilityProfile;
    targetWindowKeyHoldMsRef.current = clampedKeyHoldMs;
    preferencesAppliedRef.current = true;
    experimentalInputEnabledRef.current = normalizedPreferences.experimentalInputEnabled;
    experimentalInputModeRef.current = normalizedPreferences.experimentalInputMode;
    setExperimentalInputEnabled(normalizedPreferences.experimentalInputEnabled);
    updateTargetSelection(normalizedPreferences.selectedWindowHwnd, normalizedPreferences.selectedWindowSnapshot);
    setExperimentalInputMode(normalizedPreferences.experimentalInputMode);
    setTargetWindowMessageMethod(normalizedPreferences.targetWindowMessageMethod);
    setTargetWindowCompatibilityProfile(
      normalizedPreferences.targetWindowCompatibilityProfile,
    );
    setTargetWindowKeyHoldMs(clampedKeyHoldMs);
    queueMicrotask(() => applySkyMonitorSnapshot(monitorSnapshotRef.current));
    appendLog(text.logs.experimentalInputPreferencesRestored);

    if (normalizedPreferences.selectedWindowHwnd !== null) {
      appendLog(
        formatText(text.logs.experimentalRestoredTargetWindow, {
          target: getTargetLabelFromSnapshot(
            normalizedPreferences.selectedWindowSnapshot,
            normalizedPreferences.selectedWindowHwnd,
          ),
        }),
      );

      if (!hasAutoRefreshedRestoredWindowRef.current) {
        hasAutoRefreshedRestoredWindowRef.current = true;
        void refreshCandidateWindowsForRestoredTarget(
          normalizedPreferences.selectedWindowHwnd,
        );
      }
    }
  }

  async function refreshCandidateWindowsForRestoredTarget(
    restoredHwnd: string,
  ) {
    try {
      const windows = await listCandidateWindows();
      const currentWindows = updateCandidateWindows(
        upsertMonitoredSky(windows, monitorSnapshotRef.current.window),
      );

      const restoredWindow = currentWindows.find(
        (window) => window.hwnd === restoredHwnd,
      );

      if (
        restoredWindow &&
        shouldApplyRestoredTargetSnapshot(
          selectedWindowHwndRef.current,
          restoredHwnd,
        )
      ) {
        updateTargetSnapshot(candidateWindowToSnapshot(restoredWindow));
      }
    } catch (error) {
      appendLog(
        formatText(text.logs.experimentalWindowListFailed, {
          error: String(error instanceof Error ? error.message : error),
        }),
      );
    }
  }

  function handlePauseExperimentalPlayback() {
    if (experimentalPlaybackState !== "playing") {
      return;
    }

    experimentalPlaybackControllerRef.current?.pause();
    setExperimentalPlaybackState("paused");
    appendLog(text.logs.experimentalPlaybackPaused);
  }

  function handleResumeExperimentalPlayback() {
    if (experimentalPlaybackState !== "paused") {
      return;
    }

    experimentalPlaybackControllerRef.current?.resume();
    setExperimentalPlaybackState("playing");
    appendLog(text.logs.experimentalPlaybackResumed);
  }

  function handleSeekExperimentalPlayback(timeMs: number) {
    if (
      experimentalPlaybackState !== "playing" &&
      experimentalPlaybackState !== "paused" &&
      experimentalPlaybackState !== "finished"
    ) {
      return;
    }

    if (experimentalPlaybackState === "finished") {
      if (selectedSongIndex !== null) {
        void startExperimentalPlaybackWithPreflight(selectedSongIndex, {
          initialSeekMs: timeMs,
        });
      }
      return;
    }

    const context = backgroundPlaybackContextRef.current;
    if (context !== null) {
      context.completionEligible = false;
    }
    experimentalPlaybackControllerRef.current?.seekTo(timeMs);
  }

  async function handleStartExperimentalPlayback() {
    cancelManualStepHold();
    if (
      !experimentalInputEnabledRef.current ||
      experimentalInputModeRef.current !== "target-window-message" ||
      currentSong === null ||
      isStartingExperimentalPlayback ||
      selectedSongIndex === null
    ) {
      return false;
    }

    return runPlaybackOwnershipTransition(async (transitionToken) => {
      if (isManualPlaybackCurrentlyEngaged()) {
        const completionEligible = manualPlayback.getCompletionEligibility();
        const nextGroupIndex = await manualPlayback.stopForAutomaticHandoff();
        if (!isCurrentPlaybackOwnershipTransition(transitionToken)) return false;
        return startExperimentalPlaybackWithPreflight(selectedSongIndex, {
          completionEligible:
            nextGroupIndex === null ? undefined : completionEligible,
          initialGroupIndex: nextGroupIndex ?? undefined,
        });
      }
      manualPlayback.resetForAutomaticStart();
      return startExperimentalPlaybackWithPreflight(selectedSongIndex);
    }, false);
  }

  async function handlePlayExperimentalSong(songIndex: number) {
    cancelManualStepHold();
    if (
      !experimentalInputEnabledRef.current ||
      experimentalInputModeRef.current !== "target-window-message"
    ) {
      return false;
    }

    manualPlayback.resetForAutomaticStart();
    return startExperimentalPlaybackWithPreflight(songIndex);
  }

  async function startExperimentalPlaybackWithPreflight(
    songIndex: number,
    {
      completionEligible,
      initialGroupIndex,
      initialSeekMs,
    }: {
      completionEligible?: boolean;
      initialGroupIndex?: number;
      initialSeekMs?: number;
    } = {},
  ) {
    const preflightToken = backgroundHandoffTokenRef.current;
    const requestedPlaybackSongId = librarySongsRef.current[songIndex]?.id ?? null;
    if (
      (selectedWindowHwndRef.current === null || isSkySnapshot(selectedWindowSnapshotRef.current)) &&
      !(await ensureTargetWindowAvailableForPlayback())
    ) {
      logMissingTargetWindow();
      return false;
    }
    if (backgroundHandoffTokenRef.current !== preflightToken) return false;
    if (!isTargetWindowReadyForPlayback()) {
      logMissingTargetWindow();
      return false;
    }
    const requestedSongIndex = resolveActivePlaybackSongIndex({
      librarySongs: librarySongsRef.current,
      songId: requestedPlaybackSongId,
    });
    if (requestedSongIndex === null) return false;

    const handoffToken = beginBackgroundHandoff();
    const timing = createBackgroundHandoffTiming("background handoff");
    const rollbackPlaybackSongId =
      currentPlaybackSongIndex === null
        ? null
        : librarySongsRef.current[currentPlaybackSongIndex]?.id ?? null;

    timing.mark("request received");
    setRequestedPlaybackSongIndex(requestedSongIndex);
    timing.mark("requested-song UI update");

    const song = await resolveSongForPlayback(requestedSongIndex);
    timing.mark("score resolution");

    if (
      cancelStaleBackgroundHandoff(
        handoffToken,
        rollbackPlaybackSongId,
        timing,
        "cancelled after score resolution",
      )
    ) {
      return false;
    }

    const resolvedSongIndex = resolveActivePlaybackSongIndex({
      librarySongs: librarySongsRef.current,
      songId: requestedPlaybackSongId,
    });
    if (song === null || resolvedSongIndex === null) {
      finishBackgroundHandoff(handoffToken);
      rollbackRequestedPlaybackSong(handoffToken, rollbackPlaybackSongId);
      replayActiveSessionEventsAfterFailedHandoff();
      timing.finish("score unavailable");
      return false;
    }

    stopPreviewPlayback();
    foregroundPlayback.handleStopForegroundPlayback();

    return startExperimentalPlaybackForSong(resolvedSongIndex, song, {
      completionEligible,
      handoffToken,
      initialGroupIndex,
      initialSeekMs,
      requestedPlaybackSongId,
      rollbackPlaybackSongId,
      timing,
    });
  }

  async function prepareExperimentalSong(songIndex: number) {
    if (!experimentalInputEnabledRef.current) {
      return false;
    }

    try {
      const prepared = await prepareWarmPlaybackPlan({
        prepareResolvedSong: (resolvedSong) =>
          getOrPreparePlaybackPlan({
            priority: "warm",
            resolvedSong,
            songIndex,
          }),
        resolveSongForWarmPreparation,
        songIndex,
      });

      if (prepared === null) {
        return false;
      }
      return prepared.preparedPlanId > 0;
    } catch (error) {
      if (import.meta.env.DEV && !(error instanceof PreparationCancelledError)) {
        console.debug("[background-handoff timing] warm prepare failed", error);
      }
      return false;
    }
  }

  function isTargetWindowReadyForPlayback() {
    return selectedWindowHwndRef.current !== null;
  }

  function logMissingTargetWindow() {
    const message = text.logs.experimentalTargetWindowMissing;
    appendLog(message);
    showNotice?.(message);
  }

  function beginBackgroundHandoff() {
    const token = backgroundHandoffTokenRef.current + 1;

    backgroundHandoffTokenRef.current = token;
    isBackgroundHandoffPendingRef.current = true;
    pendingBackgroundEventsRef.current.clear();
    setIsBackgroundHandoffPending(true);
    setIsStartingExperimentalPlayback(true);
    setLastError(null);

    return token;
  }

  function finishBackgroundHandoff(token: number) {
    if (backgroundHandoffTokenRef.current !== token) {
      return;
    }

    isBackgroundHandoffPendingRef.current = false;
    setIsBackgroundHandoffPending(false);
    setIsStartingExperimentalPlayback(false);
  }

  function isLatestBackgroundHandoff(token: number) {
    return isCurrentBackgroundHandoff({
      activeHandoffToken: backgroundHandoffTokenRef.current,
      handoffToken: token,
      isPending: isBackgroundHandoffPendingRef.current,
    });
  }

  function cancelStaleBackgroundHandoff(
    handoffToken: number,
    rollbackPlaybackSongId: LibrarySongId | null,
    timing: BackgroundHandoffTiming,
    label: string,
  ) {
    if (isLatestBackgroundHandoff(handoffToken)) return false;
    rollbackRequestedPlaybackSong(handoffToken, rollbackPlaybackSongId);
    timing.finish(label);
    return true;
  }

  function rollbackRequestedPlaybackSong(
    handoffToken: number,
    rollbackPlaybackSongId: LibrarySongId | null,
  ) {
    const rollbackPlaybackSongIndex =
      resolveBackgroundHandoffRollbackSongIndex({
        activeHandoffToken: backgroundHandoffTokenRef.current,
        handoffToken,
        librarySongs: librarySongsRef.current,
        rollbackPlaybackSongId,
      });

    if (rollbackPlaybackSongIndex === undefined) {
      return;
    }

    setRequestedPlaybackSongIndex(rollbackPlaybackSongIndex);
  }

  async function startExperimentalPlaybackForSong(
    songIndex: number,
    resolvedSong: Song,
    options: {
      completionEligible?: boolean;
      handoffToken: number;
      initialGroupIndex?: number;
      initialSeekMs?: number;
      requestedPlaybackSongId: LibrarySongId | null;
      rollbackPlaybackSongId: LibrarySongId | null;
      timing: BackgroundHandoffTiming;
      preparedPlanRetryCount?: number;
    },
  ): Promise<boolean> {
    if (selectedWindowHwndRef.current === null) {
      finishBackgroundHandoff(options.handoffToken);
      rollbackRequestedPlaybackSong(
        options.handoffToken,
        options.rollbackPlaybackSongId,
      );
      options.timing.finish("missing target");
      return false;
    }

    const song = resolvedSong;

    if (song.songNotes.length === 0) {
      // An empty score never counts as a successful start, matching preview and
      // foreground playback. Roll the requested song back before the token moves.
      rollbackRequestedPlaybackSong(
        options.handoffToken,
        options.rollbackPlaybackSongId,
      );
      finishBackgroundHandoff(options.handoffToken);
      stopExperimentalPlayback({ logStopped: false });
      const message = text.logs.scoreHasNoPlayableNotes;
      appendLog(message);
      showNotice?.(message);
      options.timing.finish("empty song");
      return false;
    }

    try {
      options.timing.mark("playback-plan cache lookup");
      const preparedPlan = await getOrPreparePlaybackPlan({
        priority: "direct",
        resolvedSong: song,
        songIndex,
      });
      options.timing.mark("playback-plan prepared");
      if (
        cancelStaleBackgroundHandoff(
          options.handoffToken,
          options.rollbackPlaybackSongId,
          options.timing,
          "cancelled after playback-plan preparation",
        )
      ) {
        return false;
      }
      return startPreparedExperimentalPlaybackForSong(songIndex, song, {
        completionEligible: options.completionEligible,
        handoffToken: options.handoffToken,
        initialGroupIndex: options.initialGroupIndex,
        initialSeekMs: options.initialSeekMs,
        preparedPlanId: preparedPlan.preparedPlanId,
        cacheKey: preparedPlan.cacheKey,
        preparedPlanRetryCount: options.preparedPlanRetryCount ?? 0,
        requestedPlaybackSongId: options.requestedPlaybackSongId,
        rollbackPlaybackSongId: options.rollbackPlaybackSongId,
        timing: options.timing,
      });
    } catch (error) {
      const errorMessage = String(error);

      setLastError(errorMessage);
      appendLog(errorMessage);
      showNotice?.(errorMessage);
      finishBackgroundHandoff(options.handoffToken);
      replayActiveSessionEventsAfterFailedHandoff();
      rollbackRequestedPlaybackSong(
        options.handoffToken,
        options.rollbackPlaybackSongId,
      );
      options.timing.finish("prepare failed");
      return false;
    }
  }

  async function startPreparedExperimentalPlaybackForSong(
    songIndex: number,
    song: Song,
    options: {
      completionEligible?: boolean;
      handoffToken: number;
      initialGroupIndex?: number;
      initialSeekMs?: number;
      preparedPlanId: number;
      cacheKey: PreparedPlaybackPlanCacheKey;
      preparedPlanRetryCount: number;
      requestedPlaybackSongId: LibrarySongId | null;
      rollbackPlaybackSongId: LibrarySongId | null;
      timing: BackgroundHandoffTiming;
    },
  ): Promise<boolean> {
    if (
      cancelStaleBackgroundHandoff(
        options.handoffToken,
        options.rollbackPlaybackSongId,
        options.timing,
        "cancelled before prepared playback start",
      )
    ) {
      return false;
    }
    const targetWindowHwnd = selectedWindowHwndRef.current;
    if (targetWindowHwnd === null) {
      finishBackgroundHandoff(options.handoffToken);
      rollbackRequestedPlaybackSong(
        options.handoffToken,
        options.rollbackPlaybackSongId,
      );
      options.timing.finish("missing target before start");
      return false;
    }

    const currentTargetWindow = candidateWindowsRef.current.find((window) => window.hwnd === targetWindowHwnd);
    const currentTargetSnapshot = selectedWindowSnapshotRef.current;
    const targetWindowTitle =
      currentTargetWindow?.title ||
      currentTargetSnapshot?.title ||
      currentTargetWindow?.class_name ||
      currentTargetSnapshot?.className ||
      targetWindowHwnd;
    const method = normalizeTargetWindowMessageMethod(
      targetWindowMessageMethodRef.current,
    );
    const compatibilityProfile = normalizeTargetWindowCompatibilityProfile(
      targetWindowCompatibilityProfileRef.current,
    );
    targetWindowMessageMethodRef.current = method;
    targetWindowCompatibilityProfileRef.current = compatibilityProfile;
    setLastError(null);

    try {
      if (
        cancelStaleBackgroundHandoff(
          options.handoffToken,
          options.rollbackPlaybackSongId,
          options.timing,
          "cancelled before Rust playback invoke",
        )
      ) {
        return false;
      }
      options.timing.mark("Rust start invoke");
      const response = await startPreparedBackgroundPlayback({
        compatibilityProfile,
        hwnd: targetWindowHwnd,
        initialGroupIndex: options.initialGroupIndex,
        initialProgressMs: options.initialSeekMs,
        keyHoldMs: targetWindowKeyHoldMsRef.current,
        noteIntervalDelayMs: noteIntervalDelayMsRef.current,
        playbackSpeed: playbackSpeedRef.current,
        preparedPlanId: options.preparedPlanId,
      });
      options.timing.mark("new session accepted");

      if (!isLatestBackgroundHandoff(options.handoffToken)) {
        void stopBackgroundPlayback(response.sessionId);
        rollbackRequestedPlaybackSong(
          options.handoffToken,
          options.rollbackPlaybackSongId,
        );
        options.timing.finish("stale response stopped");
        return false;
      }

      const acceptedSongIndex = resolveActivePlaybackSongIndex({
        librarySongs: librarySongsRef.current,
        songId: options.requestedPlaybackSongId,
      });
      if (acceptedSongIndex === null) {
        void stopBackgroundPlayback(response.sessionId);
        finishBackgroundHandoff(options.handoffToken);
        rollbackRequestedPlaybackSong(options.handoffToken, options.rollbackPlaybackSongId);
        replayActiveSessionEventsAfterFailedHandoff();
        options.timing.finish("score unavailable");
        return false;
      }

      activeBackgroundSessionIdRef.current = response.sessionId;
      backgroundPlaybackContextRef.current = {
        completionEligible: resolvePlaybackCompletionEligibility({
          completionEligible: options.completionEligible,
          initialGroupIndex: options.initialGroupIndex,
          initialSeekMs: options.initialSeekMs,
        }),
        sessionId: response.sessionId,
        song,
        songId: options.requestedPlaybackSongId,
      };
      setSelectedSongIndex(acceptedSongIndex);
      experimentalPlaybackControllerRef.current = createBackgroundPlaybackController(
        response.sessionId,
      );
      finishBackgroundHandoff(options.handoffToken);
      setExperimentalPlaybackState("playing");
      setExperimentalPlaybackProgress({
        currentMs: Math.min(options.initialSeekMs ?? 0, response.totalMs),
        percent:
          response.totalMs > 0
            ? (Math.min(options.initialSeekMs ?? 0, response.totalMs) /
                response.totalMs) *
              100
            : 0,
        totalMs: response.totalMs,
      });
      appendLog(
        formatText(text.logs.experimentalPlaybackStarted, {
          songName: song.name,
          target: targetWindowTitle,
        }),
      );
      options.timing.mark("player state installed");
      flushPendingBackgroundPlaybackEvents(response.sessionId);
      warmNextLikelyExperimentalSong(acceptedSongIndex);
      options.timing.finish("started");
      return true;
    } catch (error) {
      if (!isLatestBackgroundHandoff(options.handoffToken)) {
        rollbackRequestedPlaybackSong(
          options.handoffToken,
          options.rollbackPlaybackSongId,
        );
        options.timing.finish("stale failure ignored");
        return false;
      }

      if (
        options.preparedPlanRetryCount === 0 &&
        isPreparedPlaybackPlanUnavailableError(error)
      ) {
        invalidatePlaybackPlan(options.cacheKey);
        options.timing.mark("prepared plan evicted; retrying once");
        return startExperimentalPlaybackForSong(songIndex, song, {
          completionEligible: options.completionEligible,
          handoffToken: options.handoffToken,
          initialGroupIndex: options.initialGroupIndex,
          initialSeekMs: options.initialSeekMs,
          preparedPlanRetryCount: 1,
          requestedPlaybackSongId: options.requestedPlaybackSongId,
          rollbackPlaybackSongId: options.rollbackPlaybackSongId,
          timing: options.timing,
        });
      }

      const activeSessionIdBeforeFailure = activeBackgroundSessionIdRef.current;
      const hadActiveSession = activeSessionIdBeforeFailure !== null;
      const hadPendingHandoff = isBackgroundHandoffPendingRef.current;
      finishBackgroundHandoff(options.handoffToken);
      const errorMessage = String(error);
      const isInvalidTargetWindow = isTargetWindowInvalidError(errorMessage);
      const logTemplate =
        isInvalidTargetWindow
          ? text.logs.experimentalSavedTargetWindowUnavailable
          : selectedWindow === null && selectedWindowSnapshot !== undefined
            ? text.logs.experimentalRestoredTargetWindowSendFailed
            : text.logs.experimentalPlaybackCommandFailed;

      console.warn("[real-playback] background playback start failed", {
        error,
        profile: compatibilityProfile,
        targetWindowHwnd,
      });
      setLastError(logTemplate);
      appendLog(logTemplate);
      let replayOldActiveSession = true;
      let rollbackHandled = false;
      if (isInvalidTargetWindow) {
        showNotice?.(text.logs.experimentalSavedTargetWindowUnavailableShort);
        const invalidTargetWasSky = handleInvalidTargetSelection(
          hadActiveSession || hadPendingHandoff,
        );
        const failureDecision = getInvalidStartFailureDecision({
          activeSessionExists: hadActiveSession,
          invalidTargetIsSky: invalidTargetWasSky,
        });
        replayOldActiveSession = failureDecision.replayActiveSession;
        if (failureDecision.stopActiveSession) {
          rollbackRequestedPlaybackSong(
            options.handoffToken,
            options.rollbackPlaybackSongId,
          );
          rollbackHandled = true;
          stopExperimentalPlayback({ logStopped: false });
        }
      }
      if (replayOldActiveSession) replayActiveSessionEventsAfterFailedHandoff();
      else pendingBackgroundEventsRef.current.clear();
      if (!rollbackHandled) {
        rollbackRequestedPlaybackSong(
          options.handoffToken,
          options.rollbackPlaybackSongId,
        );
      }
      options.timing.finish("start failed");
      return false;
    }
  }

  function handleExperimentalPlaybackFinished(
    songId: LibrarySongId | null,
    song: Song,
  ) {
    experimentalPlaybackControllerRef.current = null;
    backgroundPlaybackContextRef.current = null;
    activeBackgroundSessionIdRef.current = null;
    setExperimentalPlaybackState("finished");

    const currentLibrarySongs = librarySongsRef.current;
    const songIndex = resolveActivePlaybackSongIndex({
      librarySongs: currentLibrarySongs,
      songId,
    });

    if (songIndex === null) {
      setExperimentalPlaybackState("finished");
      appendLog(text.logs.experimentalPlaybackFinished);
      return;
    }

    const queuedItem =
      playbackModeRef.current === "repeat-one"
        ? null
        : peekNextQueueItemAfterCurrent(songIndex, currentLibrarySongs.length);
    const playbackOrderNextSongIndex =
      queuedItem === null && playbackModeRef.current === "repeat-all"
        ? getPlaybackOrderNextSongIndex({
            currentSongIndex: songIndex,
            isShuffleEnabled: isShuffleEnabledRef.current,
            playbackMode: playbackModeRef.current,
          })
        : null;
    const finishDecision = decidePlaybackFinish({
      allowLibraryFallback: false,
      currentSongIndex: songIndex,
      isShuffleEnabled: isShuffleEnabledRef.current,
      playbackMode: playbackModeRef.current,
      queuedSongIndex: queuedItem?.songIndex ?? playbackOrderNextSongIndex ?? null,
      songCount: currentLibrarySongs.length,
    });

    if (finishDecision.type === "repeat-current") {
      appendLog(
        formatText(text.logs.repeatOneTriggered, { songName: song.name }),
      );
      void startExperimentalPlaybackWithPreflight(songIndex);
      return;
    }

    if (finishDecision.type === "play-next") {
      const nextSong = currentLibrarySongs[finishDecision.nextSongIndex] ?? null;
      const logTemplate =
        queuedItem === null
          ? text.logs.repeatAllTriggered
          : text.logs.queueNextTriggered;

      appendLog(
        formatText(logTemplate, {
          songName: nextSong ? getLibrarySongName(nextSong) : song.name,
        }),
      );
      void startExperimentalPlaybackWithPreflight(
        finishDecision.nextSongIndex,
      ).then((started) => {
        if (!started) {
          return;
        }

        if (queuedItem === null) {
          const songs = librarySongsRef.current;
          const nextSongIndex = resolveActivePlaybackSongIndex({ librarySongs: songs, songId: nextSong?.id ?? null });
          const previousSongIndex = resolveActivePlaybackSongIndex({ librarySongs: songs, songId });
          if (nextSongIndex !== null) startQueuePlayback(nextSongIndex, previousSongIndex);
          return;
        }

        advanceQueuePlayback(queuedItem.id, songId);
      });
      return;
    }

    appendLog(text.logs.experimentalPlaybackFinished);
  }

  function getActiveTargetWindowPlaybackSongId() {
    return activeBackgroundSessionIdRef.current === null
      ? null
      : backgroundPlaybackContextRef.current?.songId ?? null;
  }

  function handleBackgroundPlaybackEvent(
    payload: BackgroundPlaybackEventPayload,
  ) {
    const route = getBackgroundPlaybackEventRoute({
      currentSessionId: activeBackgroundSessionIdRef.current ?? -1,
      eventSessionId: payload.sessionId,
      isStartPending: isBackgroundHandoffPendingRef.current,
    });

    if (route === "buffer") {
      pendingBackgroundEventsRef.current = bufferBackgroundPlaybackEvent(
        pendingBackgroundEventsRef.current,
        payload,
      );
      return;
    }

    if (route === "ignore") {
      return;
    }

    applyBackgroundPlaybackEvent(payload);
  }

  function flushPendingBackgroundPlaybackEvents(sessionId: number) {
    const pendingEvents = takePendingBackgroundPlaybackEvents(
      pendingBackgroundEventsRef.current,
      sessionId,
    );
    pendingBackgroundEventsRef.current.clear();

    for (const event of pendingEvents) {
      if (event.sessionId !== activeBackgroundSessionIdRef.current) {
        continue;
      }

      applyBackgroundPlaybackEvent(event);
    }
  }

  function replayActiveSessionEventsAfterFailedHandoff() {
    const activeSessionId = activeBackgroundSessionIdRef.current;

    if (activeSessionId === null) {
      pendingBackgroundEventsRef.current.clear();
      return;
    }

    flushPendingBackgroundPlaybackEvents(activeSessionId);
  }

  function warmNextLikelyExperimentalSong(currentSongIndex: number) {
    const currentLibrarySongs = librarySongsRef.current;
    const queuedItem =
      playbackModeRef.current === "repeat-one"
        ? null
        : peekNextQueueItemAfterCurrent(currentSongIndex, currentLibrarySongs.length);
    const nextSongIndex =
      queuedItem?.songIndex ??
      getPlaybackOrderNextSongIndex({
        currentSongIndex,
        isShuffleEnabled: isShuffleEnabledRef.current,
        playbackMode: playbackModeRef.current,
      });

    if (nextSongIndex !== null) {
      void prepareExperimentalSong(nextSongIndex);
    }
  }

  function applyBackgroundPlaybackEvent(payload: BackgroundPlaybackEventPayload) {
    if (payload.type === "progress" && payload.progress) {
      setExperimentalPlaybackProgress(payload.progress);
      return;
    }

    if (payload.type === "state" && payload.state) {
      if (payload.state === "playing" || payload.state === "paused") {
        setExperimentalPlaybackState(payload.state);
      }
      return;
    }

    if (payload.type === "finished") {
      // Let the accepted start commit its queue update before handling completion.
      window.setTimeout(() => {
        const context = backgroundPlaybackContextRef.current;
        if (context?.sessionId !== payload.sessionId) return;
        if (isBackgroundHandoffPendingRef.current) {
          handleBackgroundPlaybackEvent(payload);
          return;
        }
        if (
          !reportNaturalPlaybackCompletion({
            completedSessionIds: completedBackgroundSessionIdsRef.current,
            eligible: context.completionEligible,
            onCompleted: onPlaybackCompleted,
            sessionId: payload.sessionId,
            songId: context.songId,
          })
        ) {
          return;
        }
        handleExperimentalPlaybackFinished(context.songId, context.song);
      }, 0);
      return;
    }

    if (payload.type === "error") {
      const errorMessage = payload.error ?? text.logs.experimentalPlaybackCommandFailed;
      const isInvalidTargetWindow = isTargetWindowInvalidError(errorMessage);
      const logTemplate =
        isInvalidTargetWindow
          ? text.logs.experimentalSavedTargetWindowUnavailable
          : selectedWindow === null && selectedWindowSnapshot !== undefined
            ? text.logs.experimentalRestoredTargetWindowSendFailed
            : text.logs.experimentalPlaybackCommandFailed;

      const hadTargetPlayback =
        activeBackgroundSessionIdRef.current !== null ||
        isBackgroundHandoffPendingRef.current;
      console.warn("[real-playback] background playback worker failed", {
        error: payload.error,
        sessionId: payload.sessionId,
      });
      backgroundPlaybackContextRef.current = null;
      activeBackgroundSessionIdRef.current = null;
      experimentalPlaybackControllerRef.current = null;
      setExperimentalPlaybackState("idle");
      setLastError(logTemplate);
      appendLog(logTemplate);
      if (isInvalidTargetWindow) {
        showNotice?.(text.logs.experimentalSavedTargetWindowUnavailableShort);
        handleInvalidTargetSelection(hadTargetPlayback);
      }
    }
  }

  function createBackgroundPlaybackController(
    sessionId: number,
  ): PreviewPlaybackController {
    return {
      pause() {
        void pauseBackgroundPlayback(sessionId);
      },
      resume() {
        void resumeBackgroundPlayback(sessionId);
      },
      seekTo(timeMs) {
        void seekBackgroundPlayback(sessionId, timeMs);
      },
      stop() {
        void stopBackgroundPlayback(sessionId);
      },
      updateOptions(nextOptions) {
        void updateBackgroundPlaybackOptions({
          noteIntervalDelayMs: nextOptions.noteIntervalDelayMs,
          playbackSpeed: nextOptions.playbackSpeed,
          sessionId,
        });
      },
    };
  }

  return {
    applyExperimentalInputPreferences,
    canAttemptExperimentalPlayback,
    canStepManualPlayback,
    canStartExperimentalPlayback,
    canStopExperimentalPlayback,
    candidateWindows,
    experimentalInputEnabled,
    experimentalInputMode,
    experimentalPlaybackProgress,
    experimentalPlaybackState,
    foregroundBottomPlaybackState: foregroundPlayback.bottomPlaybackState,
    foregroundCountdown: foregroundPlayback.foregroundCountdown,
    foregroundPlaybackProgress: foregroundPlayback.foregroundPlaybackProgress,
    foregroundPlaybackState: foregroundPlayback.foregroundPlaybackState,
    getActiveForegroundPlaybackSongId:
      foregroundPlayback.getActiveForegroundPlaybackSongId,
    getActiveManualPlaybackSongId: () =>
      manualPlayback.isEngaged ? manualPlayback.manualSongId : null,
    getActiveTargetWindowPlaybackSongId,
    handleDetectSkyWindow,
    ensureTargetWindowAvailableForPlayback,
    handleExperimentalInputModeChange,
    handlePauseExperimentalPlayback,
    handlePrepareExperimentalSong: prepareExperimentalSong,
    handlePauseForegroundPlayback:
      foregroundPlayback.handlePauseForegroundPlayback,
    handlePlayExperimentalSong,
    handlePlayForegroundSong,
    handleRefreshWindows,
    handleResumeExperimentalPlayback,
    handleResumeForegroundPlayback:
      foregroundPlayback.handleResumeForegroundPlayback,
    handleSeekExperimentalPlayback,
    handleSeekForegroundPlayback:
      foregroundPlayback.handleSeekForegroundPlayback,
    handleStartExperimentalPlayback,
    handleStartForegroundPlayback,
    beginManualStepHold,
    cancelManualStepHold,
    endManualStepHold,
    handleStepManualPlayback,
    handleStopManualPlayback: () => {
      cancelManualStepHold();
      manualPlayback.stop();
    },
    handleStopForegroundPlayback:
      foregroundPlayback.handleStopForegroundPlayback,
    handleStopExperimentalPlayback,
    handleStopAllRealPlayback,
    isDetectingSkyWindow,
    isExperimentalPlaybackRunning:
      isStartingExperimentalPlayback ||
      isBackgroundHandoffPending ||
      isPlaybackOwnershipTransitionPending ||
      foregroundPlayback.isForegroundStartPending ||
      manualPlayback.isEngaged ||
      experimentalPlaybackState === "playing" ||
      experimentalPlaybackState === "paused",
    isBackgroundHandoffPending,
    isPlaybackOwnershipTransitionPending,
    isTargetWindowSelectionLocked:
      activeBackgroundSessionIdRef.current !== null ||
      isBackgroundHandoffPending ||
      (experimentalInputMode === "target-window-message" &&
        isPlaybackOwnershipTransitionPending) ||
      manualPlayback.getIsTargetWindowEngaged(),
    isForegroundStartPending: foregroundPlayback.isForegroundStartPending,
    isRefreshingWindows,
    lastError,
    manualPlaybackOutputMode: manualPlayback.manualOutputMode,
    manualPlaybackProgress: manualPlayback.progress,
    manualPlaybackShowsProgress: manualPlayback.showsProgress,
    manualPlaybackSongId: manualPlayback.manualSongId,
    manualPlaybackState: manualPlayback.state,
    selectedWindow,
    selectedWindowHwnd,
    selectedWindowSnapshot,
    skyMonitorStatus,
    setExperimentalInputEnabled: handleExperimentalInputEnabledChange,
    setSelectedWindowHwnd: handleSelectedWindowChange,
    setTargetWindowCompatibilityProfile:
      handleTargetWindowCompatibilityProfileChange,
    targetWindowCompatibilityProfile,
    targetWindowKeyHoldMs,
    targetWindowMessageMethod,
    canStartForegroundPlayback:
      experimentalInputMode === "foreground" &&
      foregroundPlayback.canStartForegroundPlayback,
    canStopForegroundPlayback: foregroundPlayback.canStopForegroundPlayback,
  };
}

function clampTargetWindowKeyHoldMs(keyHoldMs: number) {
  if (!Number.isFinite(keyHoldMs)) {
    return defaultTargetWindowKeyHoldMs;
  }

  return Math.min(
    targetWindowKeyHoldMaxMs,
    Math.max(targetWindowKeyHoldMinMs, Math.round(keyHoldMs)),
  );
}

function createBackgroundHandoffTiming(label: string): BackgroundHandoffTiming {
  if (!import.meta.env.DEV) {
    return {
      finish() {},
      mark() {},
    };
  }

  const startedAt = performance.now();
  let previousAt = startedAt;
  const marks: string[] = [];

  return {
    finish(finalLabel) {
      const now = performance.now();

      console.debug(
        `[background-handoff timing] ${label}: ${finalLabel}; total=${(
          now - startedAt
        ).toFixed(1)}ms; ${marks.join("; ")}`,
      );
    },
    mark(markLabel) {
      const now = performance.now();

      marks.push(
        `${markLabel}=+${(now - previousAt).toFixed(1)}ms (${(
          now - startedAt
        ).toFixed(1)}ms)`,
      );
      previousAt = now;
    },
  };
}

function candidateWindowToSnapshot(
  candidateWindow: CandidateWindow,
): SelectedWindowSnapshot {
  return {
    className: candidateWindow.class_name,
    hwnd: candidateWindow.hwnd,
    processName: candidateWindow.process_name ?? undefined,
    title: candidateWindow.title,
  };
}

function getTargetLabelFromSnapshot(
  snapshot: SelectedWindowSnapshot,
  hwnd: string,
) {
  if (snapshot?.title) {
    return `${snapshot.title} / HWND ${hwnd}`;
  }

  if (snapshot?.className) {
    return `${snapshot.className} / HWND ${hwnd}`;
  }

  return `HWND ${hwnd}`;
}

function isTargetWindowInvalidError(errorMessage: string) {
  const normalizedMessage = errorMessage.toLowerCase();

  return (
    normalizedMessage.includes("window") &&
    (normalizedMessage.includes("invalid") ||
      normalizedMessage.includes("no longer available"))
  );
}
