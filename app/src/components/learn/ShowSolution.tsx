"use client";

import { useRef } from "react";
import { TESTIDS } from "@/lib/testids";

/** Reference solutions live on GitHub. Honor system: warn first, then link. */
export function ShowSolution({ url }: { url: string }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className="ghost-button show-solution"
        onClick={() => dialog.current?.showModal()}
        data-testid={TESTIDS.learn.showSolution}
      >
        Show solution
      </button>
      <dialog ref={dialog} className="solution-dialog" aria-labelledby="solution-title">
        <h2 id="solution-title">Before you look</h2>
        <p>
          This shows the full answer. You learn far more by opening the hints one at a time and getting it working
          yourself, even slowly.
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            className="button-solid"
            onClick={() => dialog.current?.close()}
            data-testid={TESTIDS.learn.keepTrying}
          >
            Keep trying
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="button-secondary"
            data-testid={TESTIDS.learn.solutionLink}
          >
            Open the reference solution
          </a>
        </div>
      </dialog>
    </>
  );
}
