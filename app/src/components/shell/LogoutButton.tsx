"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { TESTIDS } from "@/lib/testids";

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button type="button" onClick={logout} className="ghost-button" data-testid={TESTIDS.shell.logout}>
      <LogOut aria-hidden />
      <span>Log out</span>
    </button>
  );
}
