import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { OpsConsole } from "@/components/ops/ops-console";
import { isOpsHost, requestHost, requireOpsViewer } from "@/lib/server/ops-auth";
import { loadOpsStatus } from "@/lib/server/ops";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export const metadata: Metadata = {
  title: "Operator console",
  description: "Private Glyph Pool operator console. Read-only lease, verifier, fleet, queue, zero-submit, fee and seat readiness state.",
  robots: { index: false, follow: false },
};

export default async function OpsPage() {
  const requestHeaders = await headers();

  if (!isOpsHost(requestHeaders)) notFound();

  const auth = await requireOpsViewer(requestHeaders);
  if (!auth.ok) notFound();

  const host = requestHost(requestHeaders);
  const initialData = await loadOpsStatus(auth.viewer, host);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <OpsConsole viewer={auth.viewer} host={host} initialData={initialData} />
    </>
  );
}
