import type { SeedData } from "@/data/fintech";

export const NICHE_IDS = ["fintech", "ecommerce", "saas"] as const;
export type NicheId = (typeof NICHE_IDS)[number];

export function isNicheId(value: string): value is NicheId {
  return (NICHE_IDS as readonly string[]).includes(value);
}

/**
 * Copy keys every skin must provide. Components read text only through these
 * keys, so a new skin changes wording without changing roles or test IDs.
 */
export type CopyKey =
  | "badge"
  | "app.name"
  | "app.tagline"
  | "nav.learn"
  | "nav.app"
  | "nav.playground";

export interface Skin {
  id: NicheId;
  /** Label in the niche switcher. */
  label: string;
  enabled: boolean;
  brand: {
    /** Name of the fictional company used in the practice app pages. */
    name: string;
    tagline: string;
  };
  copy: Record<CopyKey, string>;
  /** Deterministic practice data for this skin. */
  seed: SeedData;
}
