"use client";

import { useId } from "react";
import { setOs, useOs, type Os } from "@/lib/os";
import { TESTIDS } from "@/lib/testids";
import { CodeBlock } from "./CodeBlock";

const TABS: { os: Os; label: string; lang: string }[] = [
  { os: "windows", label: "Windows (PowerShell)", lang: "powershell" },
  { os: "macos", label: "macOS (Terminal)", lang: "bash" },
];

/** The same commands for Windows and macOS, as tabs. The choice applies to every tab group. */
export function OsTabs({ windows, macos }: { windows: string; macos: string }) {
  const current = useOs();
  const id = useId();
  const code: Record<Os, string> = { windows, macos };

  return (
    <div className="os-tabs">
      <div role="tablist" aria-label="Operating system">
        {TABS.map((t) => (
          <button
            key={t.os}
            type="button"
            role="tab"
            id={`${id}-tab-${t.os}`}
            aria-selected={current === t.os}
            aria-controls={`${id}-panel-${t.os}`}
            tabIndex={current === t.os ? 0 : -1}
            onClick={() => setOs(t.os)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") setOs(t.os === "windows" ? "macos" : "windows");
            }}
            data-testid={TESTIDS.learn.osTab(t.os)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div
          key={t.os}
          role="tabpanel"
          id={`${id}-panel-${t.os}`}
          aria-labelledby={`${id}-tab-${t.os}`}
          hidden={current !== t.os}
        >
          <CodeBlock>
            <code className={`language-${t.lang}`}>{code[t.os]}</code>
          </CodeBlock>
        </div>
      ))}
    </div>
  );
}
