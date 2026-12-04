import { FINTECH_SEED } from "@/data/fintech";
import type { Skin } from "./types";

export const fintech: Skin = {
  id: "fintech",
  label: "Fintech",
  enabled: true,
  brand: {
    name: "Kaha Bank",
    tagline: "A fictional bank built to be tested.",
  },
  copy: {
    badge: "Practice environment — not a real bank",
    "app.name": "Kaha Bank",
    "app.tagline": "A fictional bank built to be tested.",
    "nav.learn": "Learn",
    "nav.app": "Kaha Bank",
    "nav.playground": "Playground",
  },
  seed: FINTECH_SEED,
};
