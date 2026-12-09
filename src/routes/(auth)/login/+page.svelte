<script lang="ts">
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { authClient } from '$lib/auth/client';
import { normalizeUsername, safeRedirectPath, validateUsername } from '$lib/auth/credentials';
import { signInFailureMessage } from '$lib/auth/errors';
import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert/index.js';
import { Button } from '$lib/components/ui/button/index.js';
import { Input } from '$lib/components/ui/input/index.js';
import { Label } from '$lib/components/ui/label/index.js';

let username = $state('');
let password = $state('');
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
  if (password.length === 0) {
    error = 'Enter your password.';
    return;
  }

  pending = true;
  try {
    const result = await authClient.signIn.username({
      username: normalizeUsername(trimmedUsername),
      password,
    });
    if (result.error) {
      error = signInFailureMessage(result.error);
      return;
    }

    await goto(safeRedirectPath(page.url.searchParams.get('redirectTo')));
  } catch {
    error = 'Could not reach the pool API. Check your connection and try again.';
  } finally {
    pending = false;
  }
}
</script>

<svelte:head>
	<title>Sign in: Glyph Pool</title>
	<meta name="description" content="Sign in to Glyph Pool with your username and password." />
</svelte:head>

<div class="auth-card">
	<h1 class="text-[2rem] font-medium tracking-[-0.04em] text-ink">Sign in</h1>
	<p class="mt-3 text-[15px] leading-relaxed text-muted-foreground">
		Use the username and password for your pool account.
	</p>

	<form
		class="mt-8 flex flex-col gap-5 rounded-lg border border-border bg-card p-6 sm:p-8"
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
				placeholder="miner_name"
			/>
		</div>

		<div class="flex flex-col gap-2">
			<Label for="password">Password</Label>
			<Input
				id="password"
				name="password"
				type="password"
				bind:value={password}
				autocomplete="current-password"
				required
				placeholder="Your password"
			/>
		</div>

		{#if error}
			<Alert variant="destructive">
				<AlertTitle>Sign in failed</AlertTitle>
				<AlertDescription>{error}</AlertDescription>
			</Alert>
		{/if}

		<Button type="submit" disabled={pending} class="w-full">
			{pending ? 'Signing in…' : 'Sign in'}
		</Button>

		<p class="text-center text-[13px] leading-relaxed text-muted-foreground">
			No account yet?
			<a href="/register" class="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
				Create one
			</a>
		</p>
	</form>

	<p class="mt-6 text-[13px] leading-relaxed text-faint">
		The web account is separate from the miner. The miner connects with a Rig ID only.
	</p>
</div>
