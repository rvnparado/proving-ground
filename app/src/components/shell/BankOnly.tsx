"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Kaha Bank pages: the practice controls (niche, reset) only do something here. */
const BANK_PATHS = ["/login", "/signup", "/dashboard", "/playground"];

export function isBankPath(pathname: string): boolean {
  return BANK_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function BankOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return isBankPath(pathname) ? <>{children}</> : null;
}
