import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Placeholder } from "@/components/shell/Placeholder";
import { readSession, SESSION_COOKIE } from "@/lib/session";

export default async function DashboardPage() {
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  return <Placeholder title={`Welcome, ${user.displayName}`} />;
}
