import { ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  languageOptions,
  type LanguageCode,
  type UiText,
} from "../i18n/uiText";
import { isValidAccentColor } from "../lib/accentColor";
import { uiScalePresets, type UiScale } from "../lib/uiScale";
import { themeModes, type ThemeMode } from "../lib/theme";
import type { PreviewPlaybackProgress } from "../lib/playbackScheduler";
import type { AppRuntimeInfo } from "../lib/tauriApi";
import {
  applyPlaybackShortcutRecordingOutcome,
  clearManualPlaybackShortcut,
  clearPlaybackShortcutNotice,
  formatPlaybackShortcut,
  getPlaybackShortcutRecordingScope,
  getPlaybackShortcutNotice,
  getShortcutRecordingDecision,
  isUnsafeGlobalPlaybackShortcut,
  resolvePlaybackShortcutRecordingOutcome,
} from "../lib/playbackShortcuts";
import type {
  CandidateWindow,
  ExperimentalInputMode,
  ForegroundPlaybackState,
  TargetWindowCompatibilityProfile,
} from "../types/experimentalInput";
import {
  skyKeyNames,
  type KeyMapping,
  type SkyKeyName,
} from "../types/keyMapping";
import {
  defaultPlaybackShortcuts,
  playbackShortcutActions,
  type PlaybackShortcutAction,
  type PlaybackShortcutNotices,
  type PlaybackShortcuts,
} from "../types/playbackShortcuts";
import { PanelHeader } from "./PanelHeader";

type ExperimentalInputPanelState = {
  candidateWindows: CandidateWindow[];
  experimentalInputEnabled: boolean;
  experimentalInputMode: ExperimentalInputMode;
  experimentalPlaybackProgress: PreviewPlaybackProgress;
  foregroundCountdown: number | null;
  foregroundPlaybackState: ForegroundPlaybackState;
  isDetectingSkyWindow: boolean;
  isExperimentalPlaybackRunning: boolean;
  isTargetWindowSelectionLocked: boolean;
  isRefreshingWindows: boolean;
  lastError: string | null;
  skyMonitorStatus: "inactive" | "waiting" | "connected" | "reconnecting" | "manual-target";
  onDetectSkyWindow: () => void;
  onExperimentalInputEnabledChange: (enabled: boolean) => void;
  onExperimentalInputModeChange: (mode: ExperimentalInputMode) => void;
  onRefreshWindows: () => void;
  onSelectedWindowChange: (hwnd: string) => void;
  onTargetWindowCompatibilityProfileChange: (
    profile: TargetWindowCompatibilityProfile,
  ) => void;
  selectedWindowHwnd: string | null;
  selectedWindowSnapshot:
    | {
        className: string;
        hwnd: string;
        processName?: string;
        title: string;
      }
    | undefined;
  targetWindowCompatibilityProfile: TargetWindowCompatibilityProfile;
};

type SettingsPlaceholderProps = {
  accentColor: string;
  appRuntimeInfo: AppRuntimeInfo | null;
  confirmBeforeExit: boolean;
  isConfirmBeforeExitSaving: boolean;
  experimentalInput: ExperimentalInputPanelState;
  keyMapping: KeyMapping;
  language: LanguageCode;
  listeningSkyKey: SkyKeyName | null;
  listeningShortcutAction: PlaybackShortcutAction | null;
  onShortcutNoticeClear: (action?: PlaybackShortcutAction) => void;
  onAccentColorChange: (accentColor: string) => void;
  onAccentColorReset: () => void;
  onUiScaleChange: (uiScale: UiScale) => void;
  uiScale: UiScale;
  onThemeModeChange: (themeMode: ThemeMode) => void;
  themeMode: ThemeMode;
  onKeyMappingListenStart: (skyKey: SkyKeyName) => void;
  onConfirmBeforeExitChange: (confirmBeforeExit: boolean) => void;
  onLanguageChange: (language: LanguageCode) => void;
  onOpenLogDirectory: () => void;
  onPlaybackShortcutsChange: (playbackShortcuts: PlaybackShortcuts) => void;
  onShortcutRecordingEnd: () => Promise<void>;
  onShortcutRecordingUnchanged: (
    action: PlaybackShortcutAction,
  ) => boolean;
  onShortcutRecordingStart: (
    action: PlaybackShortcutAction,
  ) => Promise<boolean>;
  pendingShortcutRecordingAction: PlaybackShortcutAction | null;
  playbackShortcuts: PlaybackShortcuts;
  shortcutNotice: PlaybackShortcutNotices;
  text: UiText["settings"];
};

export function SettingsPlaceholder({
  accentColor,
  appRuntimeInfo,
  confirmBeforeExit,
  isConfirmBeforeExitSaving,
  experimentalInput,
  keyMapping,
  language,
  listeningSkyKey,
  listeningShortcutAction,
  onShortcutNoticeClear,
  onAccentColorChange,
  onAccentColorReset,
  onUiScaleChange,
  uiScale,
  onThemeModeChange,
  themeMode,
  onKeyMappingListenStart,
  onConfirmBeforeExitChange,
  onLanguageChange,
  onOpenLogDirectory,
  onPlaybackShortcutsChange,
  onShortcutRecordingEnd,
  onShortcutRecordingUnchanged,
  onShortcutRecordingStart,
  pendingShortcutRecordingAction,
  playbackShortcuts,
  shortcutNotice,
  text,
}: SettingsPlaceholderProps) {
  const [accentColorDraft, setAccentColorDraft] = useState(
    accentColor.toUpperCase(),
  );
  const [shortcutConflictNotices, setShortcutConflictNotices] =
    useState<PlaybackShortcutNotices>({});
  const shortcutBindingRefs = useRef<
    Partial<Record<PlaybackShortcutAction, HTMLButtonElement | null>>
  >({});
  const shortcutRecordingSessionAction =
    listeningShortcutAction ?? pendingShortcutRecordingAction;
  const experimentalPlaybackPercent = Math.round(
    experimentalInput.experimentalPlaybackProgress.percent,
  );
  const restoredSelectedWindow =
    experimentalInput.selectedWindowHwnd !== null &&
    !experimentalInput.candidateWindows.some(
      (window) => window.hwnd === experimentalInput.selectedWindowHwnd,
    )
      ? {
          hwnd: experimentalInput.selectedWindowHwnd,
          label: getRestoredTargetLabel(
            experimentalInput.selectedWindowSnapshot,
            experimentalInput.selectedWindowHwnd,
            text,
          ),
        }
      : null;
  const selectedWindowIsAvailable =
    experimentalInput.selectedWindowHwnd !== null &&
    experimentalInput.candidateWindows.some(
      (window) => window.hwnd === experimentalInput.selectedWindowHwnd,
    );

  useEffect(() => {
    setAccentColorDraft(accentColor.toUpperCase());
  }, [accentColor]);

  useEffect(() => {
    if (listeningSkyKey !== null) {
      void onShortcutRecordingEnd();
      if (shortcutRecordingSessionAction !== null) {
        setShortcutConflictNotices((current) =>
          clearPlaybackShortcutNotice(
            current,
            shortcutRecordingSessionAction,
          ),
        );
      }
    }
  }, [
    listeningSkyKey,
    onShortcutRecordingEnd,
    shortcutRecordingSessionAction,
  ]);

  useEffect(
    () => () => {
      void onShortcutRecordingEnd();
    },
    [onShortcutRecordingEnd],
  );

  useLayoutEffect(() => {
    if (shortcutRecordingSessionAction === null) {
      return;
    }
    const sessionAction = shortcutRecordingSessionAction;

    function cancelRecording() {
      setShortcutConflictNotices((current) =>
        clearPlaybackShortcutNotice(current, sessionAction),
      );
      void onShortcutRecordingEnd();
    }

    function handlePointerDown(event: PointerEvent) {
      const activeButton = shortcutBindingRefs.current[sessionAction];
      if (
        event.target instanceof Node &&
        activeButton?.contains(event.target)
      ) {
        return;
      }
      cancelRecording();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        cancelRecording();
      }
    }

    function handleFocusIn(event: FocusEvent) {
      const activeButton = shortcutBindingRefs.current[sessionAction];
      if (
        event.target instanceof Node &&
        !activeButton?.contains(event.target)
      ) {
        cancelRecording();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("focusin", handleFocusIn, true);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", cancelRecording);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("focusin", handleFocusIn, true);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", cancelRecording);
    };
  }, [shortcutRecordingSessionAction, onShortcutRecordingEnd]);

  useEffect(() => {
    if (listeningShortcutAction === null) {
      return;
    }

    const currentAction = listeningShortcutAction;

    function handleShortcutKeyDown(event: KeyboardEvent) {
      event.preventDefault();
      event.stopPropagation();

      const recordingOutcome = resolvePlaybackShortcutRecordingOutcome(
        playbackShortcuts,
        currentAction,
        getShortcutRecordingDecision(
          event,
          getPlaybackShortcutRecordingScope(playbackShortcuts, currentAction),
        ),
      );

      if (recordingOutcome.type === "ignore") {
        return;
      }

      if (recordingOutcome.type === "cancel") {
        setShortcutConflictNotices((current) =>
          clearPlaybackShortcutNotice(current, currentAction),
        );
      } else if (recordingOutcome.type === "duplicate") {
        setShortcutConflictNotices((current) => ({
          ...current,
          [currentAction]: text.keyboardShortcutDuplicate,
        }));
      } else if (recordingOutcome.type === "unchanged") {
        onShortcutRecordingUnchanged(currentAction);
        return;
      } else {
        onPlaybackShortcutsChange(
          applyPlaybackShortcutRecordingOutcome(
            playbackShortcuts,
            currentAction,
            recordingOutcome,
          ),
        );
        setShortcutConflictNotices((current) => {
          const remaining = clearPlaybackShortcutNotice(
            current,
            currentAction,
          );
          return recordingOutcome.fellBackToInApp
            ? {
                ...remaining,
                [currentAction]: text.keyboardShortcutUnsafeGlobal,
              }
            : remaining;
        });
      }

      void onShortcutRecordingEnd();
    }

    window.addEventListener("keydown", handleShortcutKeyDown, true);

    return () => {
      window.removeEventListener("keydown", handleShortcutKeyDown, true);
    };
  }, [
    listeningShortcutAction,
    onPlaybackShortcutsChange,
    onShortcutRecordingEnd,
    onShortcutRecordingUnchanged,
    playbackShortcuts,
    text.keyboardShortcutDuplicate,
    text.keyboardShortcutUnsafeGlobal,
  ]);

  return (
    <section className="settings-grid" aria-label={text.aria}>
      <article className="panel settings-panel experimental-input-panel">
        <PanelHeader
          id="settings-experimental-input-title"
          title={text.experimentalInputTitle}
          description={text.experimentalInputDescription}
        />
        <div className="setting-row">
          <span>{text.experimentalInputEnable}</span>
          <button
            className={`experimental-toggle${
              experimentalInput.experimentalInputEnabled ? " is-on" : ""
            }`}
            type="button"
            aria-pressed={experimentalInput.experimentalInputEnabled}
            onClick={() =>
              experimentalInput.onExperimentalInputEnabledChange(
                !experimentalInput.experimentalInputEnabled,
              )
            }
          >
            <span className="visually-hidden">
              {text.experimentalInputEnable}
            </span>
          </button>
        </div>
        <p className="experimental-setting-description">
          {experimentalInput.experimentalInputEnabled
            ? text.experimentalInputOnDescription
            : text.experimentalInputOffDescription}
        </p>
        {experimentalInput.experimentalInputEnabled ? (
          <>
            <p className="experimental-warning">
              {text.experimentalInputWarning}
            </p>
            <div className="setting-row">
              <span>{text.experimentalPlaybackMethod}</span>
            </div>
            <div className="experimental-mode-options">
              <button
                className={`experimental-mode-card${
                  experimentalInput.experimentalInputMode ===
                  "target-window-message"
                    ? " is-selected"
                    : ""
                }`}
                type="button"
                aria-pressed={
                  experimentalInput.experimentalInputMode ===
                  "target-window-message"
                }
                onClick={() =>
                  experimentalInput.onExperimentalInputModeChange(
                    "target-window-message",
                  )
                }
              >
                <strong>{text.experimentalTargetWindowMode}</strong>
                <span>{text.experimentalTargetWindowModeDescription}</span>
              </button>
              <button
                className={`experimental-mode-card${
                  experimentalInput.experimentalInputMode === "foreground"
                    ? " is-selected"
                    : ""
                }`}
                type="button"
                aria-pressed={
                  experimentalInput.experimentalInputMode === "foreground"
                }
                onClick={() =>
                  experimentalInput.onExperimentalInputModeChange("foreground")
                }
              >
                <strong>{text.experimentalForegroundMode}</strong>
                <span>{text.experimentalForegroundModeDescription}</span>
              </button>
            </div>
            {experimentalInput.experimentalInputMode ===
            "target-window-message" ? (
              <>
                <p className="experimental-setting-description">
                  {text.experimentalTargetWindowModeHelp}
                </p>
                <p className="experimental-setting-description" aria-live="polite">
                  {text.experimentalSkyMonitorStatuses[experimentalInput.skyMonitorStatus]}
                </p>
                <div className="setting-row">
                  <span>
                    {text.experimentalTargetWindowCompatibilityProfile}
                  </span>
                  <div className="language-options">
                    {(
                      [
                        "legacy-activate-scan-lparam",
                        "grouped-legacy",
                      ] as TargetWindowCompatibilityProfile[]
                    ).map((profile) => (
                      <button
                        className={`language-option${
                          experimentalInput.targetWindowCompatibilityProfile ===
                          profile
                            ? " is-selected"
                            : ""
                        }`}
                        key={profile}
                        type="button"
                        aria-pressed={
                          experimentalInput.targetWindowCompatibilityProfile ===
                          profile
                        }
                        onClick={() =>
                          experimentalInput.onTargetWindowCompatibilityProfileChange(
                            profile,
                          )
                        }
                      >
                        {
                          text.experimentalTargetWindowCompatibilityProfiles[
                            profile
                          ]
                        }
                      </button>
                    ))}
                  </div>
                </div>
                <p className="experimental-setting-description">
                  {text.experimentalTargetWindowCompatibilityHint}
                </p>
                <div className="experimental-input-actions">
                  <button
                    className="language-option"
                    type="button"
                    disabled={experimentalInput.isRefreshingWindows}
                    onClick={experimentalInput.onRefreshWindows}
                  >
                    {experimentalInput.isRefreshingWindows
                      ? text.experimentalInputRefreshing
                      : text.experimentalInputRefreshWindows}
                  </button>
                  <button
                    className="language-option"
                    type="button"
                    disabled={
                      experimentalInput.isDetectingSkyWindow ||
                      experimentalInput.isTargetWindowSelectionLocked
                    }
                    onClick={experimentalInput.onDetectSkyWindow}
                  >
                    {experimentalInput.isDetectingSkyWindow
                      ? text.experimentalInputDetecting
                      : text.experimentalInputDetectSkyWindow}
                  </button>
                </div>
                <p className="experimental-setting-description">
                  {text.experimentalTargetWindowListHint}
                </p>
                <div className="experimental-window-list">
                  {restoredSelectedWindow !== null ? (
                    <button
                      className="experimental-window-row is-selected"
                      type="button"
                      aria-pressed
                      disabled={experimentalInput.isTargetWindowSelectionLocked}
                      onClick={() =>
                        experimentalInput.onSelectedWindowChange(
                          restoredSelectedWindow.hwnd,
                        )
                      }
                    >
                      <span className="experimental-window-title">
                        {text.experimentalSavedTargetWindowLabel}
                      </span>
                      <span className="experimental-window-meta">
                        {restoredSelectedWindow.label}
                      </span>
                      <span className="experimental-window-status">
                        {text.experimentalSavedTargetWindowMissingHint}
                      </span>
                    </button>
                  ) : null}
                  {experimentalInput.candidateWindows.length === 0 ? (
                    <p>{text.experimentalInputNoWindows}</p>
                  ) : (
                    experimentalInput.candidateWindows.map((window) => (
                      <button
                        className={`experimental-window-row${
                          experimentalInput.selectedWindowHwnd === window.hwnd
                            ? " is-selected"
                            : ""
                        }`}
                        key={window.hwnd}
                        type="button"
                        disabled={experimentalInput.isTargetWindowSelectionLocked}
                        aria-pressed={
                          experimentalInput.selectedWindowHwnd === window.hwnd
                        }
                        onClick={() =>
                          experimentalInput.onSelectedWindowChange(window.hwnd)
                        }
                      >
                        <span className="experimental-window-title">
                          {experimentalInput.selectedWindowHwnd === window.hwnd &&
                          selectedWindowIsAvailable
                            ? text.experimentalCurrentTargetWindowLabel
                            : window.title || text.experimentalInputUntitledWindow}
                        </span>
                        <span className="experimental-window-meta">
                          {experimentalInput.selectedWindowHwnd === window.hwnd &&
                          selectedWindowIsAvailable
                            ? `${window.title || text.experimentalInputUntitledWindow} / `
                            : ""}
                          {window.process_name ??
                            text.experimentalInputUnknownProcess}
                          {" / "}
                          {window.class_name ||
                            text.experimentalInputUnknownClass}
                          {" / HWND "}
                          {window.hwnd}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                <div className="experimental-playback-controls">
                  <div className="experimental-target-summary">
                    <span>{text.experimentalPlaybackStatusLabel}</span>
                    <strong>
                      {experimentalInput.isExperimentalPlaybackRunning
                        ? text.experimentalPlaybackRunning
                        : text.experimentalPlaybackIdle}
                      {" / "}
                      {experimentalPlaybackPercent}%
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="experimental-setting-description">
                  {text.experimentalForegroundModeHelp}
                </p>
                <div className="experimental-playback-controls">
                  <div className="experimental-target-summary">
                    <span>{text.experimentalForegroundStatusLabel}</span>
                    <strong>
                      {experimentalInput.foregroundPlaybackState ===
                        "countdown" &&
                      experimentalInput.foregroundCountdown !== null
                        ? experimentalInput.foregroundCountdown
                        : text.experimentalForegroundStates[
                            experimentalInput.foregroundPlaybackState
                          ]}
                    </strong>
                  </div>
                </div>
              </>
            )}
            {experimentalInput.lastError !== null ? (
              <p className="parse-error">{experimentalInput.lastError}</p>
            ) : null}
          </>
        ) : null}
      </article>

      <article className="panel settings-panel key-mapping-panel">
        <PanelHeader
          id="settings-key-mapping-title"
          title={text.keyMappingTitle}
        />
        <div className="key-mapping-grid">
          {skyKeyNames.map((skyKey) => {
            const isListening = listeningSkyKey === skyKey;

            return (
              <button
                className={`key-binding-card${
                  isListening ? " is-listening" : ""
                }`}
                key={skyKey}
                type="button"
                aria-pressed={isListening}
                onClick={() => {
                  void onShortcutRecordingEnd();
                  onKeyMappingListenStart(skyKey);
                }}
              >
                <span className="key-binding-name">{skyKey}</span>
                <span className="key-binding-value">
                  {isListening ? text.keyMappingListening : keyMapping[skyKey]}
                </span>
                <span className="key-binding-helper">
                  {isListening
                    ? text.keyMappingCancelHint
                    : text.keyMappingClickHint}
                </span>
              </button>
            );
          })}
        </div>
      </article>

      <article className="panel settings-panel settings-system-panel">
        <PanelHeader
          id="settings-system-title"
          title={text.systemTitle}
        />
        <div className="setting-placeholder-list">
          <div className="setting-row">
            <span>{text.language}</span>
            <div className="language-options">
              {languageOptions.map((option) => (
                <button
                  className={`language-option${
                    language === option.code ? " is-selected" : ""
                  }`}
                  key={option.code}
                  type="button"
                  aria-pressed={language === option.code}
                  onClick={() => onLanguageChange(option.code)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <div>
              <span>{text.confirmBeforeExit}</span>
              <p className="experimental-setting-description">
                {text.confirmBeforeExitDescription}
              </p>
            </div>
            <button
              className={`experimental-toggle${
                confirmBeforeExit ? " is-on" : ""
              }`}
              type="button"
              aria-label={text.confirmBeforeExit}
              aria-pressed={confirmBeforeExit}
              aria-busy={isConfirmBeforeExitSaving}
              disabled={isConfirmBeforeExitSaving}
              onClick={() => onConfirmBeforeExitChange(!confirmBeforeExit)}
            >
              <span className="visually-hidden">{text.confirmBeforeExit}</span>
            </button>
          </div>
          <div className="setting-row">
            <span id="settings-theme-label">{text.theme}</span>
            <div
              className="ui-scale-segment theme-mode-segment"
              role="radiogroup"
              aria-labelledby="settings-theme-label"
            >
              {themeModes.map((mode) => (
                <button
                  className={`ui-scale-option${
                    mode === themeMode ? " is-active" : ""
                  }`}
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={mode === themeMode}
                  onClick={() => onThemeModeChange(mode)}
                >
                  {text.themeOptions[mode]}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <span id="settings-ui-scale-label">{text.uiScale}</span>
            <div
              className="ui-scale-segment"
              role="radiogroup"
              aria-labelledby="settings-ui-scale-label"
            >
              {uiScalePresets.map((preset) => (
                <button
                  className={`ui-scale-option${
                    preset === uiScale ? " is-active" : ""
                  }`}
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={preset === uiScale}
                  title={text.uiScaleOptions[String(preset) as keyof typeof text.uiScaleOptions]}
                  onClick={() => onUiScaleChange(preset)}
                >
                  {Math.round(preset * 100)}%
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <span>{text.accentColor}</span>
            <div className="accent-color-controls">
              <input
                className="accent-color-picker"
                type="color"
                aria-label={text.accentColorPicker}
                value={accentColor}
                onChange={(event) => onAccentColorChange(event.target.value)}
              />
              <input
                className="accent-color-hex-input"
                type="text"
                aria-label={text.accentColorHex}
                value={accentColorDraft}
                maxLength={7}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => {
                  const value = event.target.value;
                  setAccentColorDraft(value);
                  if (isValidAccentColor(value)) {
                    onAccentColorChange(value);
                  }
                }}
                onBlur={() => {
                  if (isValidAccentColor(accentColorDraft)) {
                    setAccentColorDraft(accentColorDraft.toUpperCase());
                    return;
                  }
                  setAccentColorDraft(accentColor.toUpperCase());
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) {
                    return;
                  }
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (isValidAccentColor(accentColorDraft)) {
                      onAccentColorChange(accentColorDraft);
                      setAccentColorDraft(accentColorDraft.toUpperCase());
                    } else {
                      setAccentColorDraft(accentColor.toUpperCase());
                    }
                    event.currentTarget.blur();
                  } else if (event.key === "Escape") {
                    setAccentColorDraft(accentColor.toUpperCase());
                    event.currentTarget.blur();
                  }
                }}
              />
              <button
                className="accent-color-reset"
                type="button"
                onClick={onAccentColorReset}
              >
                {text.accentColorReset}
              </button>
            </div>
          </div>
          <div className="setting-row">
            <span>{text.defaultPage}</span>
            <span className="fake-select">{text.home}</span>
          </div>
        </div>
      </article>

      <article className="panel settings-panel settings-app-info-panel">
        <PanelHeader
          id="settings-app-info-title"
          title={text.appInfoTitle}
        />
        <div className="settings-plain-row-list">
          <button
            className="settings-plain-row settings-plain-row-action"
            type="button"
            disabled={appRuntimeInfo === null}
            title={appRuntimeInfo?.logDirectory}
            onClick={onOpenLogDirectory}
          >
            <span>{text.logDirectory}</span>
            <ChevronRight
              className="settings-row-chevron"
              aria-hidden="true"
            />
          </button>
          <div className="settings-plain-row">
            <span>{text.appVersion}</span>
            <span className="settings-version-value">
              {formatAppVersion(appRuntimeInfo?.version)}
            </span>
          </div>
        </div>
      </article>

      <article className="panel settings-panel settings-shortcuts-panel">
        <PanelHeader
          id="settings-shortcuts-title"
          title={text.keyboardShortcutsTitle}
        />
        <p className="shortcut-warning">{text.keyboardShortcutWarning}</p>
        <div className="setting-placeholder-list">
          {playbackShortcutActions.map((action) => {
            const binding = playbackShortcuts[action];
            const shortcutScope = getPlaybackShortcutRecordingScope(
              playbackShortcuts,
              action,
            );
            const isUnbound = binding === null;
            const isListening = listeningShortcutAction === action;
            const isPending = pendingShortcutRecordingAction === action;
            const isDisabled =
              listeningSkyKey !== null ||
              (pendingShortcutRecordingAction !== null && !isPending);
            const rowShortcutNotice = getPlaybackShortcutNotice(
              action,
              shortcutConflictNotices,
              shortcutNotice,
            );

            return (
              <div className="shortcut-setting-item" key={action}>
                <div className="setting-row">
                  <div className="shortcut-action-label">
                    <span>{text.keyboardShortcutActions[action]}</span>
                    <button
                      type="button"
                      disabled={isUnbound || isListening || isDisabled}
                      aria-pressed={shortcutScope === "global"}
                      aria-label={
                        shortcutScope === "global"
                          ? text.keyboardShortcutScopes.inApp
                          : text.keyboardShortcutScopes.global
                      }
                      title={
                        shortcutScope === "global"
                          ? text.keyboardShortcutScopes.inApp
                          : text.keyboardShortcutScopes.global
                      }
                      onClick={() => {
                        if (binding === null) return;
                        onShortcutNoticeClear(action);
                        const isRequestingUnsafeGlobal =
                          binding.scope === "in-app" &&
                          isUnsafeGlobalPlaybackShortcut(binding);
                        onPlaybackShortcutsChange({
                          ...playbackShortcuts,
                          [action]: {
                            ...binding,
                            scope:
                              binding.scope === "global" ||
                              isRequestingUnsafeGlobal
                                ? "in-app"
                                : "global",
                          },
                        });
                        setShortcutConflictNotices((current) => {
                          const remaining = clearPlaybackShortcutNotice(
                            current,
                            action,
                          );
                          return isRequestingUnsafeGlobal
                            ? {
                                ...remaining,
                                [action]: text.keyboardShortcutUnsafeGlobal,
                              }
                            : remaining;
                        });
                      }}
                      className={`shortcut-scope-badge ${
                        shortcutScope === "global"
                          ? "is-global"
                          : "is-in-app"
                      }`}
                    >
                      {
                        text.keyboardShortcutScopes[
                          shortcutScope === "global"
                            ? "global"
                            : "inApp"
                        ]
                      }
                    </button>
                  </div>
                  <div className="shortcut-binding-actions">
                    <button
                      ref={(element) => {
                        shortcutBindingRefs.current[action] = element;
                      }}
                      className={`shortcut-binding-button${
                        isListening ? " is-listening" : ""
                      }`}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        onShortcutNoticeClear(action);
                        setShortcutConflictNotices((current) =>
                          clearPlaybackShortcutNotice(current, action),
                        );
                        void onShortcutRecordingStart(action);
                      }}
                    >
                      {isListening
                        ? text.keyboardShortcutListening
                        : binding === null
                          ? text.keyboardShortcutNotSet
                          : formatPlaybackShortcut(binding)}
                    </button>
                    {action === "manualStep" && binding !== null ? (
                      <button
                        className="shortcut-reset-button"
                        type="button"
                        disabled={isListening || isDisabled}
                        onClick={() => {
                          onShortcutNoticeClear(action);
                          setShortcutConflictNotices((current) =>
                            clearPlaybackShortcutNotice(current, action),
                          );
                          onPlaybackShortcutsChange(
                            clearManualPlaybackShortcut(playbackShortcuts),
                          );
                        }}
                      >
                        {text.keyboardShortcutClear}
                      </button>
                    ) : null}
                  </div>
                </div>
                {rowShortcutNotice ? (
                  <p className="shortcut-inline-notice" aria-live="polite">
                    {rowShortcutNotice}
                  </p>
                ) : null}
              </div>
            );
          })}
          {listeningSkyKey !== null ? (
            <p className="shortcut-helper-note">
              {text.keyboardShortcutMappingActive}
            </p>
          ) : null}
          <div className="setting-row">
            <span>{text.keyboardShortcutResetLabel}</span>
            <button
              className="shortcut-reset-button"
              type="button"
              onClick={() => {
                onShortcutNoticeClear();
                onPlaybackShortcutsChange(defaultPlaybackShortcuts);
                void onShortcutRecordingEnd();
                setShortcutConflictNotices({});
              }}
            >
              {text.keyboardShortcutReset}
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}

function formatAppVersion(version: string | undefined) {
  if (!version) {
    return "v--";
  }

  return version.startsWith("v") ? version : `v${version}`;
}

function getRestoredTargetLabel(
  snapshot: ExperimentalInputPanelState["selectedWindowSnapshot"],
  hwnd: string,
  text: UiText["settings"],
) {
  if (snapshot?.title) {
    return `${snapshot.title} / HWND ${hwnd}`;
  }

  if (snapshot?.className) {
    return `${snapshot.className} / HWND ${hwnd}`;
  }

  return `${text.experimentalInputHwndLabel} ${hwnd}`;
}
