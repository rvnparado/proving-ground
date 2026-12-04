"use client";

import { MotionConfig } from "motion/react";
import type { Motion } from "@/lib/prefs";

/** ?motion=off turns all animation off; otherwise follow the OS reduced-motion setting. */
export function MotionProvider({ motion, children }: { motion: Motion; children: React.ReactNode }) {
  return <MotionConfig reducedMotion={motion === "off" ? "always" : "user"}>{children}</MotionConfig>;
}
