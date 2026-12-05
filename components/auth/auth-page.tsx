"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, safeNextPath, signupHref } from "@/lib/auth";

type Mode = "login" | "signup";
type Provider = "discord" | "google";
type Pending = "password" | Provider | null;

const providerLabels: Record<Provider, string> = {
  discord: "Discord",
  google: "Google",
};

export function AuthPage({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduce = useReducedMotion();
  const session = authClient.useSession();

  const next = useMemo(() => safeNextPath(searchParams.get("next")), [searchParams]);

  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (session.data?.user) {
      router.replace(next);
    }
  }, [next, router, session.data]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("password");
    setError(null);

    try {
      if (mode === "signup") {
        const payload = {
          email: email.trim(),
          username: username.trim(),
          password,
          name: displayName.trim(),
        };
        const result = await authClient.signUp.email(
          payload as Parameters<typeof authClient.signUp.email>[0],
        );
        if (result.error) {
          setError(authErrorMessage(result.error, "Account not created. Check the fields and try again."));
          return;
        }
      } else {
        const result = await authClient.signIn.username({
          username: username.trim(),
          password,
        });
        if (result.error) {
          setError(authErrorMessage(result.error));
          return;
        }
      }

      router.replace(next);
      router.refresh();
    } catch (cause) {
      setError(authErrorMessage(cause, "Sign-in failed. Try again."));
    } finally {
      setPending(null);
    }
  }

  async function social(provider: Provider) {
    setPending(provider);
    setError(null);

    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: next,
        disableRedirect: true,
      });
      if (result.error) {
        setError(authErrorMessage(result.error));
        return;
      }
      const url = result.data && "url" in result.data ? result.data.url : null;
      if (typeof url === "string" && url) {
        window.location.assign(url);
        return;
      }
      setError("The provider did not return a redirect URL.");
    } catch (cause) {
      setError(authErrorMessage(cause, "Provider sign-in failed."));
    } finally {
      setPending(null);
    }
  }

  const busy = pending !== null;
  const isSignup = mode === "signup";

  return (
    <main id="main" className="shell">
      <div className="grid gap-10 pb-8 pt-12 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-16 lg:pt-16">
        <motion.section
          aria-labelledby="auth-aside-title"
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="lg:sticky lg:top-24 lg:self-start"
        >
          <p className="mono-label">Account access</p>
          <h1 id="auth-aside-title" className="display mt-4 text-[clamp(40px,5.6vw,66px)]">
            {isSignup ? (
              <>
                Join the pool.
                <br />
                <span className="text-muted">Keep the console.</span>
              </>
            ) : (
              <>
                Back to the
                <br />
                <span className="text-muted">instrument.</span>
              </>
            )}
          </h1>
          <p className="lede mt-6 text-[15px]">
            One account for the dashboard, inventory and advisory ballots. Worker tokens stay separate from your
            login.
          </p>

          <dl className="mt-9 border-t border-line">
            <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
              <dt className="text-[12px] text-muted">Primary</dt>
              <dd className="font-mono text-[11.5px]">username + password</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
              <dt className="text-[12px] text-muted">Optional</dt>
              <dd className="font-mono text-[11.5px]">Discord · Google</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5">
              <dt className="text-[12px] text-muted">Worker token</dt>
              <dd className="font-mono text-right text-[11.5px]">issued by the gateway</dd>
            </div>
          </dl>
        </motion.section>

        <motion.section
          aria-labelledby="auth-title"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-12"
        >
          <div className="max-w-[480px]">
            <p className="mono-label">{isSignup ? "Create account" : "Sign in"}</p>
            <h2 id="auth-title" className="mt-3 text-[clamp(26px,3vw,36px)] font-medium tracking-[-0.035em]">
              {isSignup ? "Register a miner account." : "Sign in to your account."}
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {isSignup
                ? "Use an email you control. Email verification is not required in this deployment."
                : "Your username is the one you registered with. Passwords are never your Qubic seed."}
            </p>

            <form onSubmit={submit} noValidate className="mt-8 space-y-5">
              {isSignup && (
                <div className="space-y-2">
                  <Label htmlFor="name">Display name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </div>
              )}

              {isSignup && (
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    inputMode="email"
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </div>

              {error && (
                <p role="alert" className="border-l border-error pl-3 text-[12.5px] leading-relaxed text-error">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={busy}>
                {pending === "password" ? "Working…" : isSignup ? "Create account" : "Sign in"}
              </Button>
            </form>

            <div className="mt-8 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-line-soft" />
              <span className="font-mono text-[10.5px] text-muted">or continue with</span>
              <span className="h-px flex-1 bg-line-soft" />
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {(["discord", "google"] as const).map((provider) => (
                <Button
                  key={provider}
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void social(provider)}
                  className="justify-between"
                >
                  <span>{providerLabels[provider]}</span>
                  <span className="font-mono text-[10px] text-muted">
                    {pending === provider ? "opening" : "OAuth"}
                  </span>
                </Button>
              ))}
            </div>

            <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
              Discord and Google work only when the deployment has OAuth credentials. A missing provider returns an
              explicit error; username and password is unaffected.
            </p>

            <p className="mt-8 border-t border-line-soft pt-4 text-[12.5px] text-muted">
              {isSignup ? (
                <>
                  Already registered?{" "}
                  <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-link text-foreground">
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New here?{" "}
                  <Link href={signupHref(next)} className="text-link text-foreground">
                    Create an account
                  </Link>
                </>
              )}
            </p>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
