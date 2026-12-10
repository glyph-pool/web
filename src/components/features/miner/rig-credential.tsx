"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function RigCredential({ rigId, label = "Worker ID" }: { rigId: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  async function copy(): Promise<void> {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(rigId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  return (
    <div className="rounded-lg bg-[var(--surface-sunken)] p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-3 font-mono text-sm leading-relaxed break-all text-foreground select-all">
        {rigId}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy Worker ID"}
        </Button>
        <p className="pixel-inline-note" aria-live="polite">
          {copied ? "Copied." : null}
          {copyFailed ? "Clipboard unavailable. Select and copy." : null}
        </p>
      </div>
    </div>
  );
}
