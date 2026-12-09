<script lang="ts">
type TurnstileOptions = {
  sitekey: string;
  theme?: 'light' | 'dark' | 'auto';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: (code?: string) => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

type TurnstileWindow = Window & { turnstile?: TurnstileApi };

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  const existing = (window as TurnstileWindow).turnstile;
  if (existing) return Promise.resolve(existing);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const finish = () => {
      const api = (window as TurnstileWindow).turnstile;
      if (api) resolve(api);
      else reject(new Error('Turnstile did not initialize.'));
    };

    const script =
      document.querySelector<HTMLScriptElement>('script[data-glyph-turnstile]') ??
      document.createElement('script');
    if (!script.dataset.glyphTurnstile) {
      script.src = SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.dataset.glyphTurnstile = 'true';
      script.addEventListener('load', finish, { once: true });
      script.addEventListener('error', () => reject(new Error('Could not load Turnstile.')), {
        once: true,
      });
      document.head.append(script);
    } else {
      script.addEventListener('load', finish, { once: true });
      if ((window as TurnstileWindow).turnstile) finish();
    }
  }).catch((cause: unknown) => {
    scriptPromise = null;
    throw cause;
  });

  return scriptPromise;
}

let {
  siteKey,
  onToken,
  onExpire,
  onError,
}: {
  siteKey: string;
  onToken: (token: string) => void;
  onExpire?: () => void;
  onError?: (message: string) => void;
} = $props();

let container: HTMLDivElement | undefined = $state();
let widgetId: string | null = null;

/** Clear the current challenge so a failed submit gets a fresh token. */
export function reset(): void {
  if (widgetId) (window as TurnstileWindow).turnstile?.reset(widgetId);
}

$effect(() => {
  const element = container;
  if (!element) return;

  let disposed = false;
  let localWidgetId: string | null = null;

  void loadTurnstile()
    .then((turnstile) => {
      if (disposed || !element.isConnected) return;
      localWidgetId = turnstile.render(element, {
        sitekey: siteKey,
        theme: 'light',
        callback: (token) => onToken(token),
        'expired-callback': () => onExpire?.(),
        'error-callback': () => onError?.('Verification failed. Try again.'),
      });
      widgetId = localWidgetId;
    })
    .catch(() => {
      if (!disposed) onError?.('Could not load verification.');
    });

  return () => {
    disposed = true;
    if (localWidgetId) (window as TurnstileWindow).turnstile?.remove(localWidgetId);
    if (widgetId === localWidgetId) widgetId = null;
  };
});
</script>

<div bind:this={container}></div>
