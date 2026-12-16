"use client";

/**
 * The practice page beside a lesson (wide screens), or a link to it (narrow screens).
 * The page is shown in an iframe: a web page displayed inside another page. It is the
 * real practice page, header and badge included, so learners see what their test sees.
 */
import { ExternalLink, PanelRightClose, PanelRightOpen } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { COOKIE } from "@/lib/prefs";
import { registerPanelOpener, registerPanelStage } from "@/lib/runner/stage";
import { TESTIDS } from "@/lib/testids";

const ONE_YEAR = 60 * 60 * 24 * 365;

interface PanelState {
  open: boolean;
  framed: boolean;
  firstPage: string;
  setOpen: (open: boolean) => void;
}

const noSubscribe = () => () => {};

const PanelContext = createContext<PanelState | null>(null);

function usePanel(): PanelState {
  const state = useContext(PanelContext);
  if (!state) throw new Error("PracticeTopline must be used inside PracticeLayout");
  return state;
}

export function PracticeLayout({
  pages,
  initialOpen,
  children,
}: {
  pages: string[];
  initialOpen: boolean;
  children: ReactNode;
}) {
  const [open, setOpenState] = useState(initialOpen);
  // A lesson opened inside the panel must not show a panel of its own.
  const framed = useSyncExternalStore(
    noSubscribe,
    () => window.self !== window.top,
    () => false,
  );

  function setOpen(next: boolean) {
    document.cookie = next
      ? `${COOKIE.panel}=; path=/; max-age=0; samesite=lax`
      : `${COOKIE.panel}=closed; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    setOpenState(next);
  }

  // The exercise runner opens a hidden panel to run a test in it.
  useEffect(() => {
    if (framed) return;
    registerPanelOpener(() => setOpen(true));
    return () => registerPanelOpener(null);
  });

  const showPanel = open && !framed;
  return (
    <PanelContext.Provider value={{ open, framed, firstPage: pages[0], setOpen }}>
      <div className="lesson-layout" data-panel={showPanel ? "open" : "closed"}>
        {children}
        {showPanel && <PracticeAside pages={pages} onHide={() => setOpen(false)} />}
      </div>
    </PanelContext.Provider>
  );
}

function PracticeAside({ pages, onHide }: { pages: string[]; onHide: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(pages[0]);
  const [shown, setShown] = useState(pages[0]);

  // The exercise runner drives this frame and draws its highlight over it.
  useEffect(() => {
    if (frame.current && stage.current) registerPanelStage({ frame: frame.current, host: stage.current });
    return () => registerPanelStage(null);
  }, [selected]);

  // Keep the title honest after the learner clicks around inside the frame.
  function onLoad() {
    try {
      const loc = frame.current?.contentWindow?.location;
      if (loc) setShown(loc.pathname + loc.search);
    } catch {
      // Same site, so this should not happen; keep the last known page.
    }
  }

  function openInNewTab() {
    window.open(shown, "_blank", "noopener");
  }

  return (
    <aside className="practice-panel" aria-labelledby="practice-title" data-testid={TESTIDS.learn.practicePanel}>
      <div className="practice-bar">
        <h2 id="practice-title">Practice page</h2>
        <label htmlFor="practice-select" className="sr-only">
          Practice page
        </label>
        <select
          id="practice-select"
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            setShown(e.target.value);
          }}
          data-testid={TESTIDS.learn.practiceSelect}
        >
          {pages.map((p) => (
            <option key={p} value={p}>
              {p.split("?")[0]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="icon-button"
          onClick={openInNewTab}
          aria-label="Open practice page in a new tab"
          title="Open in a new tab"
          data-testid={TESTIDS.learn.practiceOpen}
        >
          <ExternalLink aria-hidden />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onHide}
          aria-label="Hide practice page"
          title="Hide practice page"
          data-testid={TESTIDS.learn.practiceToggle}
        >
          <PanelRightClose aria-hidden />
        </button>
      </div>
      <div className="run-stage" ref={stage}>
        <iframe
          ref={frame}
          key={selected}
          src={selected}
          onLoad={onLoad}
          title={`Practice page: ${shown.split("?")[0]}`}
          loading="lazy"
          className="practice-frame"
          data-testid={TESTIDS.learn.practiceFrame}
        />
      </div>
    </aside>
  );
}

/** Sits beside the "Learn" breadcrumb: "Show practice page" when hidden, a new-tab link on narrow screens. */
export function PracticeTopline() {
  const { open, framed, firstPage, setOpen } = usePanel();
  if (framed) return null;
  return (
    <>
      {!open && (
        <button
          type="button"
          className="ghost-button practice-show"
          onClick={() => setOpen(true)}
          data-testid={TESTIDS.learn.practiceToggle}
        >
          <PanelRightOpen aria-hidden /> Show practice page
        </button>
      )}
      <a
        href={firstPage}
        target="_blank"
        rel="noopener"
        className="practice-link"
        data-testid={TESTIDS.learn.practiceLink}
      >
        Open practice page <ExternalLink aria-hidden />
      </a>
    </>
  );
}
