import { createElement, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { useMultiSelect } from "./useMultiSelect";

it("keeps selection in the same scope, clears it on navigation, and ignores an old deletion result", () => {
  const snapshots: Array<[boolean, string[]]> = [];
  const scopes = ["local-imports", "local-imports", "local-imports", "playlists:first", "playlists:first", "playlists:second", "playlists:first"];
  let finishOldDeletion!: () => void;

  function Harness() {
    const [step, setStep] = useState(0);
    const selection = useMultiSelect(scopes[step]);
    snapshots[step] = [selection.enabled, [...selection.selected]];

    if (step === 0) {
      selection.setEnabled(true);
      selection.selectAll(["deleted", "failed"]);
      finishOldDeletion = () => selection.deselect(["failed"]);
    }
    if (step === 1) selection.deselect(["deleted"]);
    if (step === 3) selection.selectAll(["failed"]);
    if (step === 4) finishOldDeletion();
    if (step < scopes.length - 1) setStep(step + 1);
    return null;
  }

  renderToStaticMarkup(createElement(Harness));
  expect(snapshots).toEqual([
    [false, []],
    [true, ["deleted", "failed"]],
    [true, ["failed"]],
    [true, []],
    [true, ["failed"]],
    [true, []],
    [true, []],
  ]);
});

it("drops selected IDs that are removed from the library so they do not return", () => {
  const snapshots: Array<[number, number, string[]]> = [];

  function Harness() {
    const [step, setStep] = useState(0);
    const availableSongIds =
      step === 1 ? ["a"] : ["a", "b"];
    const selection = useMultiSelect("local-imports", availableSongIds);
    snapshots.push([availableSongIds.length, selection.count, [...selection.selected]]);

    if (step === 0) {
      selection.selectAll(["a", "b"]);
      setStep(1);
    } else if (step === 1) {
      setStep(2);
    }
    return null;
  }

  renderToStaticMarkup(createElement(Harness));
  expect(snapshots[snapshots.length - 1]).toEqual([2, 1, ["a"]]);
});
