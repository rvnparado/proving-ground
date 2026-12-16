"use client";

/** Submit's feedback: what to fix (blocks a pass), tips (don't), each with why and the hint to open. */
import { TESTIDS } from "@/lib/testids";

export interface Finding {
  id: string;
  severity: "must" | "tip";
  message: string;
  why: string;
  tier?: "nudge" | "tool" | "almost" | null;
  line?: number | null;
}

const TIER_LABEL = { nudge: "Nudge", tool: "Tool", almost: "Almost" } as const;

/** Opens a hint tier of an exercise (HintTiers listens), unlocking the tiers before it. */
export function openHint(n: number, tier: keyof typeof TIER_LABEL) {
  window.dispatchEvent(new CustomEvent("pg-open-hint", { detail: { n, tier } }));
}

export function Findings({ n, findings }: { n: number; findings: Finding[] }) {
  if (!findings.length) return null;
  return (
    <ul className="runner-findings" aria-label="Feedback">
      {findings.map((f, i) => (
        <li key={`${f.id}-${i}`} className="runner-finding-card" data-severity={f.severity} data-testid={TESTIDS.runner.finding(n, i)}>
          <span className="runner-finding-label">
            {f.severity === "must" ? "To fix" : "Tip"}
            {f.line ? ` · line ${f.line}` : ""}
          </span>
          <p>{f.message}</p>
          <p className="runner-why">{f.why}</p>
          {f.tier && (
            <button type="button" className="runner-open-hint" onClick={() => openHint(n, f.tier!)} data-testid={TESTIDS.runner.openHint(n, i)}>
              Open the {TIER_LABEL[f.tier]} hint
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
