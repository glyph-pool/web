<script lang="ts">
import { toast } from 'svelte-sonner';
import { goto } from '$app/navigation';
import { signOutOfPool } from '$lib/auth/sign-out';
import { Avatar, AvatarFallback } from '$lib/components/ui/avatar/index.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '$lib/components/ui/dropdown-menu/index.js';
import { cn } from '$lib/utils.js';

let {
  username,
  role,
  align = 'start',
  class: className = '',
}: {
  username: string;
  role: string;
  align?: 'start' | 'center' | 'end';
  class?: string;
} = $props();

let signingOut = $state(false);
const initials = $derived(username.slice(0, 2).toUpperCase());

async function onSignOut(): Promise<void> {
  if (signingOut) return;
  signingOut = true;
  try {
    const failure = await signOutOfPool();
    if (failure) {
      toast.error(failure);
      return;
    }
    await goto('/');
  } finally {
    signingOut = false;
  }
}
</script>

<DropdownMenu>
	<DropdownMenuTrigger
		class={cn(
			'flex min-h-11 w-full items-center gap-3 border border-line bg-ink-950 px-2.5 py-2 text-left transition-colors duration-150 hover:border-line-strong',
			className,
		)}
	>
		<Avatar size="sm">
			<AvatarFallback>{initials}</AvatarFallback>
		</Avatar>
		<span class="min-w-0 flex-1">
			<span class="block truncate font-mono text-[11px] tracking-[0.08em] text-bone-100">
				{username}
			</span>
			<span class="block font-mono text-[9px] tracking-[0.14em] text-bone-500 uppercase">
				{role}
			</span>
		</span>
		<span class="flex shrink-0 flex-col gap-0.5" aria-hidden="true">
			<span class="block size-1 bg-bone-500"></span>
			<span class="block size-1 bg-line-strong"></span>
		</span>
	</DropdownMenuTrigger>
	<DropdownMenuContent {align} sideOffset={6} class="w-52">
		<DropdownMenuLabel>account</DropdownMenuLabel>
		<DropdownMenuItem onSelect={() => goto('/dashboard')}>Overview</DropdownMenuItem>
		<DropdownMenuItem onSelect={() => goto('/settings')}>Settings</DropdownMenuItem>
		<DropdownMenuSeparator />
		<DropdownMenuItem variant="destructive" disabled={signingOut} onSelect={onSignOut}>
			{signingOut ? 'Signing out…' : 'Sign out'}
		</DropdownMenuItem>
	</DropdownMenuContent>
</DropdownMenu>
