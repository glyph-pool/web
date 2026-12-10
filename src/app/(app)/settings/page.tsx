import type { Metadata } from "next";
import Link from "next/link";
import { DownloadIcon, ServerSquareIcon } from "@solar-icons/react/outline";
import { Suspense } from "react";

import { HudPanel, PixelPageHeader, StatusBadge } from "@/components/app/hud";
import { RefreshButton } from "@/components/app/refresh-button";
import { AppPageLoading } from "@/components/features/miner/app-loading";
import { formatTimestamp } from "@/components/features/miner/format";
import { Button } from "@/components/ui/button";
import { requirePoolSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Settings · Glyph Pool",
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<AppPageLoading variant="settings" label="Loading settings" />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const session = await requirePoolSession("/settings");
  const role = session.user.role ?? "user";
  const username = session.user.username;
  const createdAt = session.user.createdAt ?? null;
  const expiresAt = session.session?.expiresAt ?? null;

  return (
    <div className="pixel-page">
      <PixelPageHeader
        title="Settings"
        actions={<RefreshButton />}
      />

      <HudPanel title="Account" id="settings-account">
        <dl className="pixel-facts">
          <div className="pixel-kv-row">
            <dt>Username</dt>
            <dd>@{username}</dd>
          </div>
          <div className="pixel-kv-row">
            <dt>Role</dt>
            <dd className="capitalize">{role}</dd>
          </div>
          <div className="pixel-kv-row">
            <dt>Created</dt>
            <dd className="pixel-num">
              {createdAt ? formatTimestamp(createdAt) : "Not reported"}
            </dd>
          </div>
        </dl>
      </HudPanel>

      <HudPanel
        title="Session"
        id="settings-session"
        action={<StatusBadge tone="ok">Active</StatusBadge>}
      >
        <dl className="pixel-facts">
          <div className="pixel-kv-row">
            <dt>Expires</dt>
            <dd className="pixel-num">
              {expiresAt ? formatTimestamp(expiresAt) : "Not reported"}
            </dd>
          </div>
        </dl>
      </HudPanel>

      <HudPanel title="Worker credentials" id="rig-credentials">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link href="/rigs">
              <ServerSquareIcon size={16} aria-hidden="true" />
              Manage workers
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/download">
              <DownloadIcon size={16} aria-hidden="true" />
              Install miner
            </Link>
          </Button>
        </div>
      </HudPanel>
    </div>
  );
}
