"use client";

import { useState } from "react";
import { TESTIDS } from "@/lib/testids";

const TIERS = [
  { key: "nudge", label: "Nudge", help: "What to think about" },
  { key: "tool", label: "Tool", help: "Which Playwright feature to use" },
  { key: "almost", label: "Almost", help: "Nearly complete code with one gap" },
] as const;

type TierKey = (typeof TIERS)[number]["key"];

/**
 * Three hints that unlock in order: Tool only after Nudge was opened,
 * Almost only after Tool. Opened hints can be closed again.
 */
export function HintTiers({ n, hints }: { n: number; hints: Record<TierKey, React.ReactNode> }) {
  const [unlocked, setUnlocked] = useState(0); // how many tiers have been opened so far
  const [open, setOpen] = useState<Record<TierKey, boolean>>({ nudge: false, tool: false, almost: false });

  function toggle(index: number, key: TierKey) {
    setOpen((o) => ({ ...o, [key]: !o[key] }));
    setUnlocked((u) => Math.max(u, index + 1));
  }

  return (
    <div className="hints">
      <div className="hint-buttons" role="group" aria-label={`Hints for exercise ${n}`}>
        {TIERS.map((tier, i) => (
          <button
            key={tier.key}
            type="button"
            className="hint-button"
            aria-expanded={open[tier.key]}
            aria-controls={`hint-${n}-${tier.key}`}
            disabled={i > unlocked}
            title={i > unlocked ? `Open ${TIERS[i - 1].label} first` : tier.help}
            onClick={() => toggle(i, tier.key)}
            data-testid={TESTIDS.learn.hint(n, tier.key)}
          >
            {tier.label}
          </button>
        ))}
      </div>
      {TIERS.map((tier) => (
        <div
          key={tier.key}
          id={`hint-${n}-${tier.key}`}
          className={`hint-body hint-body--${tier.key}`}
          hidden={!open[tier.key]}
          data-testid={`${TESTIDS.learn.hint(n, tier.key)}-body`}
        >
          <p className="hint-label">{tier.label}</p>
          {hints[tier.key]}
        </div>
      ))}
    </div>
  );
}
