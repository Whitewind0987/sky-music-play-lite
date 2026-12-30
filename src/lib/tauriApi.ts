import { invoke } from "@tauri-apps/api/core";
import type { CustomArticulation, CustomInstrument } from "./customInstruments";
import { listen, type Event, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { PersistedAppData } from "../types/appData";
import type {
  CandidateWindow,
  TargetWindowCompatibilityProfile,
  TargetWindowMessageMethod,
} from "../types/experimentalInput";
import type { LibrarySongId } from "../types/library";
import type { Song } from "../types/score";
import type { ScoreRecordingInputEvent } from "../types/scoreRecording";
import { toCanonicalManagedSong } from "./scoreSerialization";

export type AppRuntimeInfo = {
  productName: string;
  version: string;
  logDirectory: string;
  logFile: string;
  logDirectoryFallbackUsed: boolean;
};

export type AppLogLevel = "debug" | "info" | "warn" | "error";

export type AppLogEntry = {
  details?: unknown;
  level: AppLogLevel;
  message: string;
  source: string;
};

export type ImportedScoreFileMetadata = {
  fileName: string;
  id: LibrarySongId;
  modifiedMs: number | null;
  path: string;
  sizeBytes: number;
};

export type ScoreImportFile = Pick<File, "name" | "arrayBuffer"> & {
  size?: number;
};

export async function pickScoreImportFiles(title: string): Promise<ScoreImportFile[]> {
  const selected = await invoke<Array<{
    fileName: string;
    result: { Ok: number[] } | { Err: string };
  }>>("pick_score_import_files", { title });

  return selected.map(({ fileName, result }) => ({
    name: fileName,
    size: "Ok" in result ? result.Ok.length : undefined,
    async arrayBuffer() {
      if ("Err" in result) throw new Error(result.Err);
      return Uint8Array.from(result.Ok).buffer;
    },
  }));
}

export type ImportedScoreReconcileEntry = {
  songId: LibrarySongId;
  song: Song;
};

export type ImportedScoreReconcileFailure = {
  songId: LibrarySongId;
  songName: string;
  error: string;
};

export type ImportedScoreReconcileReport = {
  createdCount: number;
  renamedCount: number;
  unchangedCount: number;
  verifiedSongIds: LibrarySongId[];
  failed: ImportedScoreReconcileFailure[];
};

export type ImportedScoreStorageMigrationFailure = {
  songId: LibrarySongId;
  error: string;
};

export type ImportedScoreStorageMigrationReport = {
  migratedCount: number;
  renamedCount: number;
  deduplicatedCount: number;
  unchangedCount: number;
  failed: ImportedScoreStorageMigrationFailure[];
};

export type PlannedPlaybackKey = {
  holdMs?: number;
  key: string;
};

export type BackgroundPlaybackPlanEvent = {
  keys: PlannedPlaybackKey[];
  timeMs: number;
};

export type BackgroundPlaybackStartRequest = {
  compatibilityProfile: TargetWindowCompatibilityProfile;
  hwnd: string;
  initialProgressMs?: number;
  keyHoldMs: number;
  noteIntervalDelayMs: number;
  playbackSpeed: number;
  plan: BackgroundPlaybackPlanEvent[];
};

export type BackgroundPlaybackPreparePlanRequest = {
  plan: BackgroundPlaybackPlanEvent[];
};

export type BackgroundPlaybackPreparedStartRequest = {
  compatibilityProfile: TargetWindowCompatibilityProfile;
  hwnd: string;
  initialProgressMs?: number;
  initialGroupIndex?: number;
  keyHoldMs: number;
  noteIntervalDelayMs: number;
  playbackSpeed: number;
  preparedPlanId: number;
};

export type ForegroundPlaybackPreparedStartRequest = {
  initialProgressMs?: number;
  initialGroupIndex?: number;
  keyHoldMs: number;
  noteIntervalDelayMs: number;
  playbackSpeed: number;
  preparedPlanId: number;
};

export type ManualPlaybackStepState = "active" | "tail";

export type ManualPlaybackStepResponse = {
  sessionId: number;
  groupIndex: number;
  groupCount: number;
  sourceTimeMs: number;
  nextSourceTimeMs: number | null;
  totalMs: number;
  hasNextGroup: boolean;
  didAdvance: boolean;
  state: ManualPlaybackStepState;
};

export type ManualPlaybackProgress = {
  currentMs: number;
  totalMs: number;
  groupIndex: number;
  groupCount: number;
  hasNextGroup: boolean;
};

export type ManualPlaybackEventPayload = {
  sessionId: number;
  type: "finished" | "error";
  state: "finished" | "error";
  error?: string;
  progress?: ManualPlaybackProgress;
};

export type ManualBackgroundPlaybackPreparedStartRequest = {
  preparedPlanId: number;
  hwnd: string;
  compatibilityProfile: TargetWindowCompatibilityProfile;
  keyHoldMs: number;
  startGroupIndex?: number;
};

export type ManualForegroundPlaybackPreparedStartRequest = {
  preparedPlanId: number;
  keyHoldMs: number;
  startGroupIndex?: number;
};

export type AutomaticPlaybackHandoffResponse = {
  sessionId: number;
  nextGroupIndex: number;
  groupCount: number;
};

export type BackgroundPlaybackStartResponse = {
  sessionId: number;
  totalMs: number;
};

export type BackgroundPlaybackPreparePlanResponse = {
  preparedPlanId: number;
};

export type BackgroundPlaybackProgress = {
  currentMs: number;
  percent: number;
  totalMs: number;
};

export type BackgroundPlaybackEventPayload = {
  error?: string;
  progress?: BackgroundPlaybackProgress;
  sessionId: number;
  state?: string;
  type: "error" | "finished" | "progress" | "state";
};

export type SkyWindowMonitorSnapshot = {
  revision: number;
  window: CandidateWindow | null;
};

export type SkyWindowLifecycleEventPayload = SkyWindowMonitorSnapshot & {
  kind: "available" | "unavailable" | "replaced";
  previousWindow: CandidateWindow | null;
};

export type ScoreRecordingStartRequest = {
  sessionId: number;
  targetHwnd: string;
  keys: string[];
};

export type ScoreRecordingEndResponse = {
  warning: string | null;
  endedAtMs: number;
};

export type NativeScoreRecordingEventPayload = ScoreRecordingInputEvent;

export type ExportedScoreFile = {
  fileName: string;
  path: string;
};

export function setWebviewZoom(scaleFactor: number): Promise<void> {
  return getCurrentWebview().setZoom(scaleFactor);
}

export async function readNativeWindowSize(): Promise<{
  width: number;
  height: number;
}> {
  const appWindow = getCurrentWindow();
  const [physicalSize, scaleFactor] = await Promise.all([
    appWindow.innerSize(),
    appWindow.scaleFactor(),
  ]);

  // OS DPI scaling only: unlike innerWidth/innerHeight, this size is independent
  // of WebView zoom, including while a previous zoom request is still in flight.
  return physicalSize.toLogical(scaleFactor);
}

export function loadAppData(): Promise<unknown | null> {
  return invoke<unknown | null>("load_app_data");
}

export function saveAppData(appData: PersistedAppData): Promise<string> {
  return invoke<string>("save_app_data", { appData });
}

export function resolveImportedScoresDirectory(): Promise<string> {
  return invoke<string>("resolve_imported_scores_directory");
}

export function ensureImportedScoresDirectory(): Promise<string> {
  return invoke<string>("ensure_imported_scores_directory");
}

export function saveImportedScoreSong(
  songId: LibrarySongId,
  song: Song,
): Promise<string> {
  return invoke<string>("save_imported_score_song", {
    songId,
    song: toCanonicalManagedSong(song),
  });
}

export function readImportedScoreSong(songId: LibrarySongId): Promise<Song> {
  return invoke<Song>("read_imported_score_song", { songId });
}

export function importedScoreFileExists(
  songId: LibrarySongId,
): Promise<boolean> {
  return invoke<boolean>("imported_score_file_exists", { songId });
}

export function deleteImportedScoreFile(
  songId: LibrarySongId,
): Promise<boolean> {
  return invoke<boolean>("delete_imported_score_file", { songId });
}

export function listImportedScoreFiles(): Promise<ImportedScoreFileMetadata[]> {
  return invoke<ImportedScoreFileMetadata[]>("list_imported_score_files");
}

export function reconcileImportedScoreFiles(
  entries: ImportedScoreReconcileEntry[],
): Promise<ImportedScoreReconcileReport> {
  return invoke<ImportedScoreReconcileReport>("reconcile_imported_score_files", {
    entries,
  });
}

export function migrateImportedScoreStorage(
  songIds: LibrarySongId[],
): Promise<ImportedScoreStorageMigrationReport> {
  return invoke<ImportedScoreStorageMigrationReport>(
    "migrate_imported_score_storage",
    { request: { songIds } },
  );
}

export function clearImportedScoreFiles(): Promise<number> {
  return invoke<number>("clear_imported_score_files");
}

export function openImportedScoresDirectory(): Promise<void> {
  return invoke<void>("open_imported_scores_directory");
}

export function exportImportedScoreSong(
  songId: LibrarySongId,
): Promise<ExportedScoreFile> {
  return invoke<ExportedScoreFile>("export_imported_score_song", { songId });
}

export function openExportedScoresDirectory(): Promise<void> {
  return invoke<void>("open_exported_scores_directory");
}

export function listCandidateWindows(): Promise<CandidateWindow[]> {
  return invoke<CandidateWindow[]>("list_candidate_windows");
}

export function findSkyWindow(): Promise<CandidateWindow | null> {
  return invoke<CandidateWindow | null>("find_sky_window");
}

export function getSkyWindowMonitorState(): Promise<SkyWindowMonitorSnapshot> {
  return invoke<SkyWindowMonitorSnapshot>("get_sky_window_monitor_state");
}

export function listenSkyWindowLifecycleEvents(
  handler: (event: Event<SkyWindowLifecycleEventPayload>) => void,
): Promise<UnlistenFn> {
  return listen<SkyWindowLifecycleEventPayload>("sky-window-lifecycle-event", handler);
}

export function startScoreRecording(
  request: ScoreRecordingStartRequest,
): Promise<void> {
  return invoke<void>("start_score_recording", { request });
}

export function stopScoreRecording(
  sessionId: number,
): Promise<ScoreRecordingEndResponse> {
  return invoke<ScoreRecordingEndResponse>("stop_score_recording", { sessionId });
}

export function cancelScoreRecording(
  sessionId: number,
): Promise<ScoreRecordingEndResponse> {
  return invoke<ScoreRecordingEndResponse>("cancel_score_recording", {
    sessionId,
  });
}

export function listenScoreRecordingEvents(
  handler: (event: Event<NativeScoreRecordingEventPayload>) => void,
): Promise<UnlistenFn> {
  return listen<NativeScoreRecordingEventPayload>(
    "score-recording-event",
    handler,
  );
}

export function sendKeyGroupToWindowMessage({
  compatibilityProfile,
  hwnd,
  keyHoldMs,
  keys,
  method,
}: {
  compatibilityProfile: TargetWindowCompatibilityProfile;
  hwnd: string;
  keyHoldMs: number;
  keys: string[];
  method: TargetWindowMessageMethod;
}): Promise<string> {
  return invoke<string>("send_key_group_to_window_message", {
    compatibilityProfile,
    hwnd,
    keyHoldMs,
    keys,
    method,
  });
}

export function sendForegroundKeyGroup(keys: string[]): Promise<string> {
  return invoke<string>("send_foreground_key_group", { keys });
}

export function startBackgroundPlayback(
  request: BackgroundPlaybackStartRequest,
): Promise<BackgroundPlaybackStartResponse> {
  return invoke<BackgroundPlaybackStartResponse>("start_background_playback", {
    request,
  });
}

export function prepareBackgroundPlaybackPlan(
  request: BackgroundPlaybackPreparePlanRequest,
): Promise<BackgroundPlaybackPreparePlanResponse> {
  return invoke<BackgroundPlaybackPreparePlanResponse>(
    "prepare_background_playback_plan",
    { request },
  );
}

export function startPreparedBackgroundPlayback(
  request: BackgroundPlaybackPreparedStartRequest,
): Promise<BackgroundPlaybackStartResponse> {
  return invoke<BackgroundPlaybackStartResponse>(
    "start_prepared_background_playback",
    { request },
  );
}

// Stage 1 exposes the Rust foreground engine without migrating the current
// foreground React controller. A later stage will opt into these wrappers.
export function startPreparedForegroundPlayback(
  request: ForegroundPlaybackPreparedStartRequest,
): Promise<BackgroundPlaybackStartResponse> {
  return invoke<BackgroundPlaybackStartResponse>(
    "start_prepared_foreground_playback",
    { request },
  );
}

export function startPreparedManualBackgroundPlayback(
  request: ManualBackgroundPlaybackPreparedStartRequest,
): Promise<ManualPlaybackStepResponse> {
  return invoke<ManualPlaybackStepResponse>(
    "start_prepared_manual_background_playback",
    { request },
  );
}

export function startPreparedManualForegroundPlayback(
  request: ManualForegroundPlaybackPreparedStartRequest,
): Promise<ManualPlaybackStepResponse> {
  return invoke<ManualPlaybackStepResponse>(
    "start_prepared_manual_foreground_playback",
    { request },
  );
}

export function stepManualPlayback(
  sessionId: number,
): Promise<ManualPlaybackStepResponse> {
  return invoke<ManualPlaybackStepResponse>("step_manual_playback", {
    request: { sessionId },
  });
}

export function stopManualPlayback(sessionId: number): Promise<void> {
  return invoke<void>("stop_manual_playback", {
    request: { sessionId },
  });
}

export function pauseBackgroundPlayback(sessionId: number): Promise<void> {
  return invoke<void>("pause_background_playback", { sessionId });
}

export function pauseForegroundPlayback(sessionId: number): Promise<void> {
  return invoke<void>("pause_foreground_playback", { sessionId });
}

export function resumeBackgroundPlayback(sessionId: number): Promise<void> {
  return invoke<void>("resume_background_playback", { sessionId });
}

export function resumeForegroundPlayback(sessionId: number): Promise<void> {
  return invoke<void>("resume_foreground_playback", { sessionId });
}

export function stopBackgroundPlayback(sessionId: number): Promise<void> {
  return invoke<void>("stop_background_playback", { sessionId });
}

export function stopForegroundPlayback(sessionId: number): Promise<void> {
  return invoke<void>("stop_foreground_playback", { sessionId });
}

export function seekBackgroundPlayback(
  sessionId: number,
  timeMs: number,
): Promise<void> {
  return invoke<void>("seek_background_playback", { sessionId, timeMs });
}

export function seekForegroundPlayback(
  sessionId: number,
  timeMs: number,
): Promise<void> {
  return invoke<void>("seek_foreground_playback", { sessionId, timeMs });
}

export function updateBackgroundPlaybackOptions({
  noteIntervalDelayMs,
  playbackSpeed,
  sessionId,
}: {
  noteIntervalDelayMs: number;
  playbackSpeed: number;
  sessionId: number;
}): Promise<void> {
  return invoke<void>("update_background_playback_options", {
    request: { noteIntervalDelayMs, playbackSpeed, sessionId },
  });
}

export function updateForegroundPlaybackOptions({
  noteIntervalDelayMs,
  playbackSpeed,
  sessionId,
}: {
  noteIntervalDelayMs: number;
  playbackSpeed: number;
  sessionId: number;
}): Promise<void> {
  return invoke<void>("update_foreground_playback_options", {
    request: { noteIntervalDelayMs, playbackSpeed, sessionId },
  });
}

export function listenBackgroundPlaybackEvents(
  handler: (event: Event<BackgroundPlaybackEventPayload>) => void,
): Promise<UnlistenFn> {
  return listen<BackgroundPlaybackEventPayload>(
    "background-playback-event",
    handler,
  );
}

export function listenForegroundPlaybackEvents(
  handler: (event: Event<BackgroundPlaybackEventPayload>) => void,
): Promise<UnlistenFn> {
  return listen<BackgroundPlaybackEventPayload>(
    "foreground-playback-event",
    handler,
  );
}

export function pauseAutomaticPlaybackForManualHandoff(
  sessionId: number,
): Promise<AutomaticPlaybackHandoffResponse> {
  return invoke<AutomaticPlaybackHandoffResponse>(
    "pause_automatic_playback_for_manual_handoff",
    { sessionId },
  );
}

export function listenManualPlaybackEvents(
  handler: (event: Event<ManualPlaybackEventPayload>) => void,
): Promise<UnlistenFn> {
  return listen<ManualPlaybackEventPayload>("manual-playback-event", handler);
}

export function getAppRuntimeInfo(): Promise<AppRuntimeInfo> {
  return invoke<AppRuntimeInfo>("get_app_runtime_info");
}

export function appendAppLog(entry: AppLogEntry): Promise<void> {
  return invoke<void>("append_app_log", { entry });
}

export function openLogDirectory(): Promise<void> {
  return invoke<void>("open_log_directory");
}

export function forceCloseApp(): Promise<void> {
  return invoke<void>("force_close_app");
}

export function listCustomInstruments() {
  return invoke<CustomInstrument[]>("list_custom_instruments");
}

export async function chooseCustomInstrumentFolder(title: string): Promise<File[] | null> {
  const bytes = await invoke<ArrayBuffer>("choose_custom_instrument_folder", { title });
  if (bytes.byteLength === 0) return null;
  const headerEnd = 4 + new DataView(bytes).getUint32(0, true);
  const samples: CustomInstrument["samples"] = JSON.parse(new TextDecoder().decode(bytes.slice(4, headerEnd)));
  let offset = headerEnd;
  return samples.map(({ name, size }) => {
    const file = new File([bytes.slice(offset, offset + size)], name);
    offset += size;
    return file;
  });
}

export async function importCustomInstrument(name: string, articulation: CustomArticulation, files: File[]) {
  const header = new TextEncoder().encode(JSON.stringify({
    name, articulation, samples: files.map(file => ({ name: file.name, size: file.size })),
  }));
  const size = new ArrayBuffer(4);
  new DataView(size).setUint32(0, header.byteLength, true);
  const bytes = await new Blob([size, header, ...files]).arrayBuffer();
  return invoke<CustomInstrument>("import_custom_instrument", bytes);
}

export function readCustomInstrumentSample(id: string, index: number) {
  return invoke<ArrayBuffer>("read_custom_instrument_sample", { id, index });
}

export function renameCustomInstrument(id: string, newName: string) {
  return invoke<CustomInstrument>("rename_custom_instrument", { id, newName });
}

export function deleteCustomInstrument(id: string) {
  return invoke<void>("delete_custom_instrument", { id });
}

export function setCustomInstrumentDisabled(id: string, disabled: boolean) {
  return invoke<CustomInstrument>("set_custom_instrument_disabled", { id, disabled });
}
