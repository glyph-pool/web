type PoolPublicStatus = {
  status?: string;
  service?: string;
  version?: string;
  environment?: string;
};

export type PoolStatusState = 'checking' | 'online' | 'degraded' | 'offline' | 'unavailable';

let state = $state<PoolStatusState>('checking');
let report = $state<PoolPublicStatus | null>(null);
let inFlight: AbortController | null = null;
let timer: number | undefined;
let subscribers = 0;

async function refresh(): Promise<void> {
  inFlight?.abort();
  const controller = new AbortController();
  inFlight = controller;
  try {
    const response = await fetch('/api/v1/public/status', {
      headers: { accept: 'application/json' },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5_000)]),
    });
    if (!response.ok) {
      state = 'unavailable';
      report = null;
      return;
    }
    const body = (await response.json()) as PoolPublicStatus;
    if (typeof body?.status !== 'string') {
      state = 'unavailable';
      report = null;
      return;
    }
    report = body;
    state = body.status === 'ok' ? 'online' : body.status === 'degraded' ? 'degraded' : 'offline';
  } catch {
    if (!controller.signal.aborted) {
      state = 'unavailable';
      report = null;
    }
  } finally {
    if (inFlight === controller) inFlight = null;
  }
}

function start(): void {
  void refresh();
  timer = window.setInterval(() => void refresh(), 30_000);
  document.addEventListener('visibilitychange', onVisibility);
}

function stop(): void {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  document.removeEventListener('visibilitychange', onVisibility);
  inFlight?.abort();
  inFlight = null;
}

function onVisibility(): void {
  if (document.visibilityState === 'visible') void refresh();
}

export const poolStatus = {
  get state(): PoolStatusState {
    return state;
  },
  get status(): string | undefined {
    return report?.status;
  },
  get version(): string | undefined {
    return report?.version;
  },
  get environment(): string | undefined {
    return report?.environment;
  },
  refresh,
  subscribe(): () => void {
    subscribers += 1;
    if (subscribers === 1) start();
    return () => {
      subscribers -= 1;
      if (subscribers === 0) stop();
    };
  },
};
