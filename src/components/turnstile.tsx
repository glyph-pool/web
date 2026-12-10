"use client";

import { useEffect, useRef } from "react";

type TurnstileOptions = {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (code?: string) => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

type TurnstileWindow = Window & { turnstile?: TurnstileApi };

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  const existing = (window as TurnstileWindow).turnstile;
  if (existing) return Promise.resolve(existing);
  if (scriptPromise) return scriptPromise;

  const { promise, resolve, reject } = Promise.withResolvers<TurnstileApi>();

  const finish = () => {
    const api = (window as TurnstileWindow).turnstile;
    if (api) resolve(api);
    else reject(new Error("Turnstile did not initialize."));
  };

  const script =
    document.querySelector<HTMLScriptElement>("script[data-glyph-turnstile]") ??
    document.createElement("script");

  if (!script.dataset.glyphTurnstile) {
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.dataset.glyphTurnstile = "true";
    script.addEventListener("load", finish, { once: true });
    script.addEventListener("error", () => reject(new Error("Could not load Turnstile.")), {
      once: true,
    });
    document.head.append(script);
  } else {
    script.addEventListener("load", finish, { once: true });
    if ((window as TurnstileWindow).turnstile) finish();
  }

  scriptPromise = promise.catch((cause: unknown) => {
    scriptPromise = null;
    throw cause;
  });

  return scriptPromise;
}

type Props = {
  siteKey: string;
  onToken: (token: string) => void;
  onExpire?: () => void;
  onError?: (message: string) => void;
  /** Increment to clear a spent or failed challenge. */
  resetSignal?: number;
};

/** Explicit-render Turnstile widget. The token is single-use and short-lived. */
export function Turnstile({ siteKey, onToken, onExpire, onError, resetSignal = 0 }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const callbacks = useRef({ onToken, onExpire, onError });
  useEffect(() => {
    callbacks.current = { onToken, onExpire, onError };
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    let disposed = false;
    let localWidgetId: string | null = null;

    void loadTurnstile()
      .then((turnstile) => {
        if (disposed || !element.isConnected) return;
        localWidgetId = turnstile.render(element, {
          sitekey: siteKey,
          theme: "dark",
          callback: (token) => callbacks.current.onToken(token),
          "expired-callback": () => callbacks.current.onExpire?.(),
          "error-callback": () => callbacks.current.onError?.("Verification failed. Try again."),
        });
        widgetId.current = localWidgetId;
      })
      .catch(() => {
        if (!disposed) callbacks.current.onError?.("Could not load verification.");
      });

    return () => {
      disposed = true;
      if (localWidgetId) (window as TurnstileWindow).turnstile?.remove(localWidgetId);
      if (widgetId.current === localWidgetId) widgetId.current = null;
    };
  }, [siteKey]);

  const previousReset = useRef(resetSignal);
  useEffect(() => {
    if (resetSignal === previousReset.current) return;
    previousReset.current = resetSignal;
    if (widgetId.current) (window as TurnstileWindow).turnstile?.reset(widgetId.current);
  }, [resetSignal]);

  return <div ref={container} />;
}
