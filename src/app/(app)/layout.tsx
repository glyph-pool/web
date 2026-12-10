import "@fontsource-variable/space-grotesk";
import "./app.css";

import { requirePoolSession, accountRole } from "@/lib/session";
import { AppShell } from "@/components/app/app-shell";
import { fetchWorkers } from "@/components/features/miner/api.server";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePoolSession();
  const username =
    session.user.username ?? session.user.displayUsername ?? session.user.id ?? "Account";
  const rigsResult = await fetchWorkers();
  const rigCounts = rigsResult.ok
    ? {
        active: rigsResult.data.filter((rig) => rig.revokedAt === null).length,
        inactive: rigsResult.data.filter((rig) => rig.revokedAt !== null).length,
      }
    : null;

  return (
    <AppShell username={username} role={accountRole(session)} rigCounts={rigCounts}>
      {children}
    </AppShell>
  );
}
