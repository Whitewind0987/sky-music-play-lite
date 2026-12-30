// SPDX-FileCopyrightText: 2026 Whitewind0987
// SPDX-License-Identifier: GPL-3.0-only

import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LibraryPanel } from "./LibraryPanel";
import { LibrarySortingControl } from "./LibrarySortingControl";
import { uiText } from "../i18n/uiText";
import { createLibrarySong } from "../lib/libraryCollections";
import { createDefaultV1ToV2UpgradePreferences } from "../lib/v1ToV2UpgradePreferences";
import type { LibrarySortingControls } from "../types/librarySorting";
import { getLibraryEditModeActions, isLibrarySortEditActive, librarySortEditReducer } from "../lib/librarySortEditing";

type Props = ComponentProps<typeof LibraryPanel>;
const noOp = () => {};
const song = createLibrarySong({
  name: "Example song", bpm: 120, bitsPerPage: 16, pitchLevel: 0,
  isComposed: false, songNotes: [{ time: 100, key: "Key0" }],
}, 1);

function controls(overrides: Partial<LibrarySortingControls> = {}): LibrarySortingControls {
  return {
    mode: "custom", supportsAdded: true, canEdit: true, isEditing: false, canReorder: false,
    onToggleEditing: noOp, onModeChange: noOp, onReorder: noOp,
    ...overrides,
  };
}

function props(overrides: Partial<Props> = {}): Props {
  return {
    items: [{ librarySong: song, songIndex: 41, isLiked: false }], sorting: controls(),
    playbackSongId: null, playbackState: "idle", manualState: "idle", builtInPagination: null,
    hasSearchQuery: false, importDisabled: false, importError: "", isQueueOpen: false,
    locateScoreRequest: null, playlists: [], searchQuery: "", selectedCategory: "local-imports",
    selectedPlaylist: null, selectedPlaylistId: null, selectedSongIndex: 41,
    isV1ToV2UpgradePreferenceReady: true, upgradeBlocked: false,
    v1ToV2UpgradePreferences: createDefaultV1ToV2UpgradePreferences(),
    text: uiText["zh-CN"].library,
    isBuiltInSongLoading: () => false, isLocalSongExporting: () => false,
    onAddSongToPlaylist: () => ({ status: "added" }), onAddToQueue: noOp,
    onCreatePlaylistWithSong: noOp, onCreatePlaylistRequest: noOp,
    onDeleteLocalSong: noOp, onExportLocalSong: noOp,
    onMoveLocalSong: noOp, onDeletePlaylist: noOp,
    onChooseScoreFiles: noOp, onLoadScoreInfo: async () => ({}),
    onLocateSelectedSong: noOp, onPaginationNotice: noOp,
    onPrepareSong: noOp, onPlaySong: noOp, onPlayAll: noOp, onPlaySongNext: noOp,
    onRemoveFromLiked: noOp, onRemoveSongFromPlaylist: noOp, onRenamePlaylist: noOp,
    multiSelect: {
      enabled: false, selected: new Set(), count: 0,
      isSelected: () => false, toggle: noOp, selectAll: noOp, deselect: noOp, clear: noOp,
      setEnabled: noOp,
    },
    onResolveUpgradeSource: async () => null, onUpgradeSourceLoadFailed: noOp,
    onSearchQueryChange: noOp, onSelectSong: noOp, onToggleLiked: noOp, onUpgradeBlocked: noOp,
    onUpgradeSongToV2: async () => ({ status: "failed", message: "unused" }),
    onV1ToV2UpgradePreferencesChange: noOp, ...overrides,
  };
}

const render = (overrides: Partial<Props> = {}) => renderToStaticMarkup(createElement(LibraryPanel, props(overrides)));

describe("library sort editing and toolbar markup", () => {
  it.each(["zh-CN", "en-US"] as const)("renders the Converted empty state without an Import button (%s)", language => {
    const text = uiText[language].library;
    const html = render({ selectedCategory: "converted", items: [], text });
    expect(html).toContain(text.categoryEmptyStates.converted.title);
    expect(html).toContain(text.categoryEmptyStates.converted.description);
    expect(html).toContain('class="library-sort-trigger"');
    expect(html).not.toContain('class="library-import-area"');
  });

  it("retains Edit / Done and drag handles for Converted songs", () => {
    const items = [{ librarySong: { ...song, libraryGroup: "converted" as const }, songIndex: 41, isLiked: true }];
    const normal = render({ selectedCategory: "converted", items });
    expect(normal).toContain('class="library-sort-edit-button"');
    expect(normal).not.toContain('class="library-reorder-handle"');
    const editing = render({ selectedCategory: "converted", items, sorting: controls({ isEditing: true, canReorder: true }) });
    expect(editing).toContain('class="library-reorder-handle"');
    expect(editing).toContain(uiText["zh-CN"].library.sorting.done);
  });

  it("hides handles and instructions in normal Custom Order without leaving a handle element", () => {
    const html = render();
    expect(html).toContain("编辑排序");
    expect(html).not.toContain('class="library-reorder-handle"');
    expect(html).not.toContain(uiText["zh-CN"].library.sorting.customHint);
    expect(html).toContain('library-song-row is-selected');
  });

  it("renders draggable handles, Done and instructions only while editing", () => {
    const html = render({ sorting: controls({ isEditing: true, canReorder: true }) });
    expect(html).toContain('class="library-reorder-handle"');
    expect(html).toContain('draggable="true"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("完成");
    expect(html).toContain(uiText["zh-CN"].library.sorting.customHint);
  });

  it("wires Edit/Done to the toggle callback without invoking any reorder", () => {
    let scope: string | null = null;
    const onReorder = vi.fn();
    const onToggleEditing = () => { scope = librarySortEditReducer(scope, { type: "toggle", scope: "local-imports", canEdit: true }); };
    for (const expected of ["local-imports", null, "local-imports"]) {
      const tree = LibrarySortingControl({ sorting: controls({ onToggleEditing, onReorder }), disabled: false, text: uiText["zh-CN"].library.sorting });
      const editButton = tree.props.children.find((child: { props?: { className?: string } } | null) =>
        child?.props?.className === "library-sort-edit-button");
      editButton.props.onClick();
      expect(scope).toBe(expected);
    }
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("hides handles on Done and reopens with the same reordered rows", () => {
    const second = { ...song, id: "local-second", metadata: { ...song.metadata, name: "Second song" } };
    const items = [
      { librarySong: second, songIndex: 42, isLiked: false },
      { librarySong: song, songIndex: 41, isLiked: false },
    ];
    let editingScope: string | null = "local-imports";
    const action = { type: "toggle", scope: "local-imports", canEdit: true } as const;
    for (const expectedEditing of [false, true]) {
      editingScope = librarySortEditReducer(editingScope, action);
      const isEditing = isLibrarySortEditActive(editingScope, "local-imports", true);
      const html = render({ items, sorting: controls({ isEditing, canReorder: isEditing }) });
      expect(html.includes('class="library-reorder-handle"')).toBe(expectedEditing);
      expect(html.indexOf('data-library-reorder-id="local-second"'))
        .toBeLessThan(html.indexOf(`data-library-reorder-id="${song.id}"`));
    }
    expect(items.map(item => item.songIndex)).toEqual([42, 41]);
  });

  it("exits custom sorting before entering multi-select", () => {
    const calls: string[] = [];
    const actions = getLibraryEditModeActions({
      enabled: false,
      clear: () => calls.push("clear"),
      setEnabled: enabled => calls.push(`multi-select:${enabled}`),
    }, {
      isEditing: true,
      onToggleEditing: () => calls.push("exit sorting"),
    });

    actions.toggleMultiSelect();

    expect(calls).toEqual(["exit sorting", "multi-select:true"]);
  });

  it("clears and exits multi-select before entering custom sorting", () => {
    const calls: string[] = [];
    const actions = getLibraryEditModeActions({
      enabled: true,
      clear: () => calls.push("clear"),
      setEnabled: enabled => calls.push(`multi-select:${enabled}`),
    }, {
      isEditing: false,
      onToggleEditing: () => calls.push("enter sorting"),
    });

    actions.toggleSorting();

    expect(calls).toEqual(["clear", "multi-select:false", "enter sorting"]);
  });

  it("places multi-select after search and keeps the right-side controls grouped", () => {
    const html = render();
    const left = html.indexOf('class="library-search-actions"');
    const search = html.indexOf('class="library-search"');
    const multi = html.indexOf('class="library-multi-select-control"');
    const group = html.indexOf('class="library-content-actions"');
    const sort = html.indexOf('class="library-sort-trigger"');
    const edit = html.indexOf('class="library-sort-edit-button"');
    const importArea = html.indexOf('class="library-import-area"');
    expect(left).toBeGreaterThan(-1);
    expect(left).toBeLessThan(search);
    expect(search).toBeLessThan(multi);
    expect(multi).toBeLessThan(group);
    expect(group).toBeLessThan(sort);
    expect(sort).toBeLessThan(edit);
    expect(edit).toBeLessThan(importArea);
    expect(html.slice(group, importArea)).toContain('class="library-sort-group"');
    expect(html).toContain("lucide-list-checks");
    expect(html.slice(importArea)).toContain("lucide-plus");
  });

  it("keeps the same action group in categories without an import button", () => {
    const html = render({ selectedCategory: "liked" });
    expect(html).toContain('class="library-content-actions"');
    expect(html).toContain('class="library-sort-trigger"');
    expect(html).not.toContain('class="library-import-area"');
  });

  it("disables Edit during search and keeps handles hidden", () => {
    const html = render({ hasSearchQuery: true, searchQuery: "Example", sorting: controls({ canEdit: false }) });
    expect(html).toMatch(/class="library-sort-edit-button"[^>]*disabled=""/);
    expect(html).not.toContain('class="library-reorder-handle"');
    expect(html).toContain(uiText["zh-CN"].library.sorting.searchDisabled);
  });

  it("hides editing controls for automatic sorting", () => {
    const html = render({ sorting: controls({ mode: "name-asc", canEdit: false }) });
    expect(html).not.toContain('class="library-sort-edit-button"');
    expect(html).not.toContain('class="library-reorder-handle"');
  });

  it.each([false, true])("preserves normal row/playback affordances while editing=%s", isEditing => {
    const html = render({ sorting: controls({ isEditing, canReorder: isEditing }) });
    expect(html).toContain('role="button" tabindex="0"');
    expect(html).toContain(`aria-label="${uiText["zh-CN"].library.playThisScoreAction}: Example song"`);
    expect(html).toContain('class="library-song-row is-selected');
    expect(html).toContain("Example song");
  });

  it("uses English Edit Order / Done labels", () => {
    const text = uiText["en-US"].library.sorting;
    expect(renderToStaticMarkup(createElement(LibrarySortingControl, { sorting: controls(), disabled: false, text }))).toContain("Edit Order");
    expect(renderToStaticMarkup(createElement(LibrarySortingControl, { sorting: controls({ isEditing: true }), disabled: false, text }))).toContain("Done");
  });
});
