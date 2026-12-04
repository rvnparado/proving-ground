"use client";

import { useRouter } from "next/navigation";
import { SWITCHER_OPTIONS } from "@/niches";
import type { NicheId } from "@/niches/types";
import { COOKIE } from "@/lib/prefs";
import { TESTIDS } from "@/lib/testids";

export function NicheSwitcher({ current }: { current: NicheId }) {
  const router = useRouter();

  function change(event: React.ChangeEvent<HTMLSelectElement>) {
    document.cookie = `${COOKIE.niche}=${event.target.value}; path=/; samesite=lax`;
    router.refresh();
  }

  return (
    <label className="niche-switcher">
      <span className="sr-only">Niche</span>
      <select value={current} onChange={change} data-testid={TESTIDS.shell.nicheSwitcher}>
        {SWITCHER_OPTIONS.map((option) => (
          <option key={option.id} value={option.id} disabled={!option.enabled}>
            {option.enabled ? option.label : `${option.label} (coming soon)`}
          </option>
        ))}
      </select>
    </label>
  );
}
