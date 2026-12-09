<script lang="ts">
import { goto } from '$app/navigation';
import { PUBLIC_TURNSTILE_SITE_KEY } from '$env/static/public';
import { authClient } from '$lib/auth/client';
import {
  normalizeUsername,
  syntheticEmail,
  validatePassword,
  validateUsername,
} from '$lib/auth/credentials';
import { signInFailureMessage, signUpFailureMessage } from '$lib/auth/errors';
import Turnstile from '$lib/components/Turnstile.svelte';
import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import { Input } from '$lib/components/ui/input/index.js';
import { Label } from '$lib/components/ui/label/index.js';

const turnstileSiteKey = PUBLIC_TURNSTILE_SITE_KEY;

let username = $state('');
let password = $state('');
let confirmPassword = $state('');
let turnstileToken = $state('');
let turnstileWidget = $state<{ reset: () => void }>();
let error = $state<string | null>(null);
let pending = $state(false);

async function onSubmit(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  if (pending) return;
  error = null;

  const trimmedUsername = username.trim();
  const usernameProblem = validateUsername(trimmedUsername);
  if (usernameProblem) {
    error = usernameProblem;
    return;
  }

  const passwordProblem = validatePassword(password);
  if (passwordProblem) {
    error = passwordProblem;
    return;
  }

  if (password !== confirmPassword) {
    error = 'Passwords do not match.';
    return;
  }

  if (turnstileSiteKey && turnstileToken.length === 0) {
    error = 'Complete the verification challenge first.';
    return;
  }

  pending = true;
  try {
    const captchaHeaders =
      turnstileToken.length > 0 ? { headers: { 'x-captcha-response': turnstileToken } } : undefined;

    const signUp = await authClient.signUp.email({
      email: syntheticEmail(trimmedUsername),
      name: trimmedUsername,
      password,
      username: normalizeUsername(trimmedUsername),
      displayUsername: trimmedUsername,
      ...(captchaHeaders ? { fetchOptions: captchaHeaders } : {}),
    });
    if (signUp.error) {
      error = signUpFailureMessage(signUp.error);
      return;
    }

    if (turnstileSiteKey) {
      // A Turnstile token is single-use and was consumed by sign-up. The pool
      // creates the session during sign-up (`autoSignIn`), so confirm that
      // session instead of replaying the spent token on sign-in.
      const session = await authClient.getSession();
      if (session.error || !session.data) {
        error =
          'Account created, but the pool did not establish a session. Sign in with your new account.';
        return;
      }
    } else {
      const signIn = await authClient.signIn.username({
        username: normalizeUsername(trimmedUsername),
        password,
      });
      if (signIn.error) {
        error = `Account created, but sign in failed. ${signInFailureMessage(signIn.error)}`;
        return;
      }
    }

    await goto('/dashboard');
  } catch {
    error = 'Could not reach the pool API. Check your connection and try again.';
  } finally {
    pending = false;
    if (turnstileSiteKey) {
      turnstileToken = '';
      turnstileWidget?.reset();
    }
  }
}
</script>

<svelte:head>
	<title>Create an account — Glyph Pool</title>
	<meta name="description" content="Create a Glyph Pool account with a username and password." />
</svelte:head>

<div class="w-full max-w-md">
	<div class="flex items-center gap-3">
		<span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
		<p class="eyebrow">Account</p>
	</div>
	<h1 class="mt-6 font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50">
		Create a pool account
	</h1>
	<p class="mt-3 text-sm leading-relaxed text-bone-300">
		Pick a username and password. Accounts are username-first: no email address is required, and
		no mail is sent.
	</p>

	<form
		class="corner-frame mt-8 flex flex-col gap-6 bg-ink-900/40 p-6 sm:p-8"
		onsubmit={onSubmit}
		novalidate
	>
		<div class="flex flex-col gap-2">
			<Label for="username">Username</Label>
			<Input
				id="username"
				name="username"
				type="text"
				bind:value={username}
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				required
				minlength={3}
				maxlength={24}
				placeholder="miner_name"
			/>
			<span class="font-mono text-[10px] tracking-[0.06em] text-bone-500">
				Letters, numbers, and underscores. 3–24 characters.
			</span>
		</div>

		<div class="flex flex-col gap-2">
			<Label for="password">Password</Label>
			<Input
				id="password"
				name="password"
				type="password"
				bind:value={password}
				autocomplete="new-password"
				required
				minlength={12}
				maxlength={128}
				placeholder="At least 12 characters"
			/>
		</div>

		<div class="flex flex-col gap-2">
			<Label for="confirmPassword">Confirm password</Label>
			<Input
				id="confirmPassword"
				name="confirmPassword"
				type="password"
				bind:value={confirmPassword}
				autocomplete="new-password"
				required
				minlength={12}
				maxlength={128}
				placeholder="Repeat the password"
			/>
		</div>

		{#if turnstileSiteKey}
			<div class="flex flex-col gap-2">
				<span class="eyebrow">Verification</span>
				<Turnstile
					bind:this={turnstileWidget}
					siteKey={turnstileSiteKey}
					onToken={(token) => (turnstileToken = token)}
					onExpire={() => (turnstileToken = '')}
					onError={(message) => (error = message)}
				/>
			</div>
		{/if}

		{#if error}
			<Alert variant="destructive">
				<AlertTitle>Account creation failed</AlertTitle>
				<AlertDescription>{error}</AlertDescription>
			</Alert>
		{/if}

		<Button type="submit" disabled={pending} class="w-full">
			{pending ? 'Creating account…' : 'Create account'}
		</Button>

		<p class="text-center text-xs leading-relaxed text-bone-500">
			Already have an account?
			<a
				href="/login"
				class="text-bone-100 underline decoration-line-strong underline-offset-4 hover:text-bone-50"
			>
				Sign in
			</a>
		</p>
	</form>

	<p class="mt-6 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
		The account's required email field is derived as
		<span class="text-bone-300">&lt;username&gt;@id.glyph-pool.invalid</span>. The
		<span class="text-bone-300">.invalid</span> domain never receives mail; password recovery is an
		administrative action.
	</p>
</div>
