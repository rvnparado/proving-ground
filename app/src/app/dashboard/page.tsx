import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { readSession, SESSION_COOKIE } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard · Proving Ground" };

export default async function DashboardPage() {
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  return <DashboardView displayName={user.displayName} />;
}
