"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  normalizeUsername,
  syntheticEmail,
  validatePassword,
  validateUsername,
} from "@/lib/auth/credentials";
import { signInFailureMessage, signUpFailureMessage, type AuthFailure } from "@/lib/auth/errors";
import { Turnstile } from "@/components/turnstile";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthField } from "../_components/auth-field";
import { AuthPanel } from "../_components/auth-panel";

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);

    const trimmedUsername = username.trim();
    const usernameProblem = validateUsername(trimmedUsername);
    if (usernameProblem) {
      setError(usernameProblem);
      return;
    }

    const passwordProblem = validatePassword(password);
    if (passwordProblem) {
      setError(passwordProblem);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (turnstileSiteKey && turnstileToken.length === 0) {
      setError("Complete the verification challenge first.");
      return;
    }

    setPending(true);
    try {
      const captchaHeaders =
        turnstileToken.length > 0
          ? { headers: { "x-captcha-response": turnstileToken } }
          : undefined;

      const signUp = await authClient.signUp.email({
        email: syntheticEmail(trimmedUsername),
        name: trimmedUsername,
        password,
        username: normalizeUsername(trimmedUsername),
        displayUsername: trimmedUsername,
        ...(captchaHeaders ? { fetchOptions: captchaHeaders } : {}),
      });
      if (signUp.error) {
        setError(signUpFailureMessage(signUp.error as AuthFailure));
        return;
      }

      if (turnstileSiteKey) {
        // A Turnstile token is single-use and was consumed by sign-up. The pool
        // creates the session during sign-up (`autoSignIn`), so confirm that
        // session instead of replaying the spent token on sign-in.
        const session = await authClient.getSession();
        if (session.error || !session.data) {
          setError(
            "Account created, but the pool did not establish a session. Sign in with your new account.",
          );
          return;
        }
      } else {
        const signIn = await authClient.signIn.username({
          username: normalizeUsername(trimmedUsername),
          password,
        });
        if (signIn.error) {
          setError(
            `Account created, but sign in failed. ${signInFailureMessage(signIn.error as AuthFailure)}`,
          );
          return;
        }
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the pool API. Check your connection and try again.");
    } finally {
      setPending(false);
      if (turnstileSiteKey) {
        setTurnstileToken("");
        setResetSignal((value) => value + 1);
      }
    }
  }

  return (
    <AuthPanel title="Create account">
      <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
        <AuthField
          id="username"
          name="username"
          type="text"
          label="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={3}
          maxLength={24}
          placeholder="miner_name"
        />

        <AuthField
          id="password"
          name="password"
          type="password"
          label="Password"
          revealable
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          placeholder="At least 12 characters"
        />

        <AuthField
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          revealable
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          placeholder="Repeat the password"
        />

        {turnstileSiteKey ? (
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium text-ink-soft">Verification</span>
            <div className="flex min-h-[65px] items-center">
              <Turnstile
                siteKey={turnstileSiteKey}
                onToken={setTurnstileToken}
                onExpire={() => setTurnstileToken("")}
                onError={setError}
                resetSignal={resetSignal}
              />
            </div>
          </div>
        ) : null}

        {error ? (
          <Alert variant="destructive" className="px-4 py-3">
            <AlertTitle className="text-[12px] font-medium text-destructive">
              Account creation failed
            </AlertTitle>
            <AlertDescription className="text-[13px] leading-[1.65] text-destructive/85">
              {error}
            </AlertDescription>
          </Alert>
        ) : null}

        <Button type="submit" className="mt-2 w-full" disabled={pending} aria-busy={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-7 text-center text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
        >
          Sign in
        </Link>
      </p>
    </AuthPanel>
  );
}
