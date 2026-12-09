<script lang="ts">
import { AltArrowDownLinearIcon } from '@solar-icons/svelte';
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
			'flex min-h-11 w-full items-center gap-3 rounded-md border border-transparent px-2 py-1.5 text-left transition-colors duration-150 hover:bg-secondary/60',
			className,
		)}
	>
		<Avatar size="sm">
			<AvatarFallback>{initials}</AvatarFallback>
		</Avatar>
		<span class="min-w-0 flex-1">
			<span class="block truncate text-[13px] font-medium text-ink">{username}</span>
			<span class="block truncate text-[11px] text-muted-foreground capitalize">{role}</span>
		</span>
		<AltArrowDownLinearIcon size={14} class="shrink-0 text-faint" />
	</DropdownMenuTrigger>
	<DropdownMenuContent {align} sideOffset={6} class="w-56">
		<DropdownMenuLabel>Account</DropdownMenuLabel>
		<DropdownMenuItem onSelect={() => goto('/dashboard')}>Overview</DropdownMenuItem>
		<DropdownMenuItem onSelect={() => goto('/settings')}>Settings</DropdownMenuItem>
		<DropdownMenuSeparator />
		<DropdownMenuItem variant="destructive" disabled={signingOut} onSelect={onSignOut}>
			{signingOut ? 'Signing out…' : 'Sign out'}
		</DropdownMenuItem>
	</DropdownMenuContent>
</DropdownMenu>
