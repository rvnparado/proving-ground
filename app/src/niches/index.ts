import { fintech } from "./fintech";
import type { CopyKey, NicheId, Skin } from "./types";

/** Skins that exist only as "coming soon" entries in the switcher (v1). */
const placeholders: Pick<Skin, "id" | "label" | "enabled">[] = [
  { id: "ecommerce", label: "E-commerce", enabled: false },
  { id: "saas", label: "SaaS", enabled: false },
];

export const SKINS: Record<"fintech", Skin> = { fintech };

export const SWITCHER_OPTIONS: Pick<Skin, "id" | "label" | "enabled">[] = [
  { id: fintech.id, label: fintech.label, enabled: fintech.enabled },
  ...placeholders,
];

export const DEFAULT_NICHE: NicheId = "fintech";

/** Unknown or not-yet-enabled niches fall back to fintech. */
export function getSkin(id?: string): Skin {
  if (id && id in SKINS) {
    const skin = SKINS[id as keyof typeof SKINS];
    if (skin.enabled) return skin;
  }
  return SKINS[DEFAULT_NICHE as keyof typeof SKINS];
}

export function t(skin: Skin, key: CopyKey): string {
  return skin.copy[key];
}
