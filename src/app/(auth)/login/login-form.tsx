"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  normalizeUsername,
  safeRedirectPath,
  validateUsername,
} from "@/lib/auth/credentials";
import { signInFailureMessage, type AuthFailure } from "@/lib/auth/errors";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthField } from "../_components/auth-field";
import { AuthPanel } from "../_components/auth-panel";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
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
    if (password.length === 0) {
      setError("Enter your password.");
      return;
    }

    setPending(true);
    try {
      const result = await authClient.signIn.username({
        username: normalizeUsername(trimmedUsername),
        password,
      });
      if (result.error) {
        setError(signInFailureMessage(result.error as AuthFailure));
        return;
      }

      router.push(safeRedirectPath(searchParams.get("redirectTo")));
      router.refresh();
    } catch {
      setError("Could not reach the pool API. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthPanel title="Sign in">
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
          autoComplete="current-password"
          required
          placeholder="Your password"
        />

        {error ? (
          <Alert variant="destructive" className="px-4 py-3">
            <AlertTitle className="text-[12px] font-medium text-destructive">Sign in failed</AlertTitle>
            <AlertDescription className="text-[13px] leading-[1.65] text-destructive/85">
              {error}
            </AlertDescription>
          </Alert>
        ) : null}

        <Button
          type="submit"
          className="mt-2 w-full"
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-7 text-center text-[13px] text-muted-foreground">
        No account yet?{" "}
        <Link
          href="/register"
          className="font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink"
        >
          Create one
        </Link>
      </p>
    </AuthPanel>
  );
}
