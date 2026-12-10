"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { redirectToLogin } from "@/components/features/miner/api-client";
import { formatHashrate } from "@/components/features/miner/format";
import { parseRigList } from "@/components/features/miner/parsers";
import type { Rig } from "@/components/features/miner/types";

const POLL_INTERVAL_MS = 10_000;
const SAMPLE_RETENTION_MS = 60 * 60_000;
const GRAPH_WINDOW_MS = 30 * 60_000;

type Sample = { at: number; rate: number | null };

type LiveValue = {
  samples: Sample[];
  error: string | null;
  updatedAt: number | null;
};

const LiveContext = createContext<LiveValue | null>(null);

function rateFromRigs(rigs: Rig[], workerId: string | null): number | null {
  if (workerId !== null) {
    const rig = rigs.find((candidate) => candidate.id === workerId);
    if (!rig) return null;
    const parsed = Number(rig.telemetry?.hashesPerSecond);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
  let total = 0;
  let reported = false;
  for (const rig of rigs) {
    if (rig.revokedAt !== null) continue;
    const parsed = Number(rig.telemetry?.hashesPerSecond);
    if (!Number.isFinite(parsed) || parsed < 0) continue;
    total += parsed;
    reported = true;
  }
  return reported ? total : null;
}

async function readRigs(): Promise<Rig[]> {
  const response = await fetch("/api/v1/rigs", {
    headers: { accept: "application/json" },
    credentials: "same-origin",
    cache: "no-store",
  });
  if (response.status === 401) {
    redirectToLogin();
    throw new Error("Your session ended.");
  }
  if (!response.ok) throw new Error(`The worker API returned HTTP ${response.status}.`);
  const payload: unknown = await response.json().catch(() => null);
  const rigs = parseRigList(payload);
  if (rigs === null) throw new Error("The worker API returned an unreadable response.");
  return rigs;
}

export function DashboardLiveProvider({
  workerId,
  initialSample,
  children,
}: {
  workerId: string | null;
  initialSample: { at: number; rate: number } | null;
  children: ReactNode;
}) {
  const [samples, setSamples] = useState<Sample[]>(() =>
    initialSample ? [{ at: initialSample.at, rate: initialSample.rate }] : [],
  );
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(initialSample?.at ?? null);

  useEffect(() => {
    let cancelled = false;
    let inFlight = false;

    const poll = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const rigs = await readRigs();
        if (cancelled) return;
        const now = Date.now();
        const rate = rateFromRigs(rigs, workerId);
        setSamples((previous) =>
          [...previous, { at: now, rate }].filter(
            (sample) => sample.at >= now - SAMPLE_RETENTION_MS,
          ),
        );
        setUpdatedAt(now);
        setError(null);
      } catch (reason) {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : "Live sampling failed.");
        }
      } finally {
        inFlight = false;
      }
    };

    void poll();
    const timer = setInterval(() => void poll(), POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [workerId]);

  const value = useMemo(() => ({ samples, error, updatedAt }), [samples, error, updatedAt]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

function useLive(): LiveValue {
  const value = useContext(LiveContext);
  if (!value) throw new Error("Dashboard live components require DashboardLiveProvider.");
  return value;
}

export function HashrateGraph() {
  const { samples, error, updatedAt } = useLive();
  const latest = samples[samples.length - 1] ?? null;
  const endAt = latest?.at ?? 0;
  const points = samples.filter(
    (sample) => sample.rate !== null && sample.at >= endAt - GRAPH_WINDOW_MS,
  );
  const rates = points.map((sample) => sample.rate ?? 0);
  const peak = Math.max(...rates, 0);
  const scale = peak > 0 ? peak * 1.1 : 1;
  const startAt = endAt - GRAPH_WINDOW_MS;
  const width = 640;
  const height = 160;
  const coordinates = points.map((sample) => {
    const x = endAt === startAt ? width : ((sample.at - startAt) / GRAPH_WINDOW_MS) * width;
    const y = height - ((sample.rate ?? 0) / scale) * height;
    return { x, y };
  });
  const path = coordinates
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="pixel-value-lg">
          {latest?.rate == null ? "—" : formatHashrate(String(latest.rate))}
          <span className="pixel-value-unit">live</span>
        </p>
        <p className="text-xs text-muted-foreground">
          10s sampling
        </p>
      </div>
      <div className="mt-4">
        {samples.length === 0 ? (
          <p className="pixel-inline-note">Waiting for the first sample.</p>
        ) : points.length === 0 ? (
          <p className="pixel-inline-note">
            No hashrate was reported in the last 30 minutes. Missing readings are not charted
            as zero.
          </p>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Reported hashrate for the last 30 minutes, peak ${formatHashrate(String(peak))}`}
            className="h-40 w-full text-ink"
            preserveAspectRatio="none"
          >
            {coordinates.length === 1 ? (
              <circle
                cx={coordinates[0]?.x ?? 0}
                cy={coordinates[0]?.y ?? height}
                r="3"
                fill="currentColor"
                vectorEffect="non-scaling-stroke"
              />
            ) : (
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
        )}
        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-faint">
          <span>−30m</span>
          <span>{points.length > 0 ? `peak ${formatHashrate(String(peak))}` : "—"}</span>
          <span>now</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-faint">
        {error
          ? `Live sampling paused: ${error}`
          : updatedAt === null
            ? "Not sampled yet."
            : `Last sample ${new Date(updatedAt).toISOString().slice(11, 19)} UTC · ${samples.length} sample${samples.length === 1 ? "" : "s"} this visit.`}
      </p>
    </div>
  );
}

const PERFORMANCE_WINDOWS = [
  { label: "1m", ms: 60_000 },
  { label: "5m", ms: 5 * 60_000 },
  { label: "15m", ms: 15 * 60_000 },
  { label: "30m", ms: 30 * 60_000 },
  { label: "1h", ms: 60 * 60_000 },
] as const;

function averageRate(samples: Sample[], windowMs: number, endAt: number): number | null {
  if (endAt === 0) return null;
  const points = samples.filter(
    (sample) => sample.rate !== null && sample.at >= endAt - windowMs,
  );
  if (points.length < 2) return null;
  let total = 0;
  for (const sample of points) total += sample.rate ?? 0;
  return total / points.length;
}

export function PerformancePanel() {
  const { samples, updatedAt } = useLive();
  const endAt = samples[samples.length - 1]?.at ?? 0;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[20rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--line-soft)] text-[11px] text-muted-foreground">
              <th scope="col" className="py-1.5 pl-0 pr-3 text-left font-medium">
                period
              </th>
              <th scope="col" className="px-2 py-1.5 text-right font-medium">
                avg hashrate
              </th>
              <th scope="col" className="py-1.5 pl-2 pr-0 text-right font-medium">
                samples
              </th>
            </tr>
          </thead>
          <tbody>
            {PERFORMANCE_WINDOWS.map((window) => {
              const average = averageRate(samples, window.ms, endAt);
              const reported = samples.filter(
                (sample) => sample.rate !== null && sample.at >= endAt - window.ms,
              ).length;
              return (
                <tr key={window.label} className="border-b border-[var(--line-soft)]">
                  <td className="py-1.5 pl-0 pr-3 text-xs text-muted-foreground">
                    {window.label}
                  </td>
                  <td className="pixel-num px-2 py-1.5 text-right text-xs text-ink">
                    {average === null ? "—" : formatHashrate(String(average))}
                  </td>
                  <td className="pixel-num py-1.5 pl-2 pr-0 text-right text-[11px] text-muted-foreground">
                    {reported}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-faint">
        Sampled this visit. Averages use only polled readings from this page session; longer
        windows stay blank until at least two samples fall inside them.
        {updatedAt === null
          ? ""
          : ` Last sample ${new Date(updatedAt).toISOString().slice(11, 19)} UTC.`}
      </p>
    </div>
  );
}
