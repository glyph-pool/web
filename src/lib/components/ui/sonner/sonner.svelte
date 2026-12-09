<script lang="ts">
import {
  CheckCircleLinearIcon as CircleCheckIcon,
  InfoCircleLinearIcon as InfoIcon,
  LoaderLinearIcon as LoaderIcon,
  CloseCircleLinearIcon as OctagonXIcon,
  DangerTriangleLinearIcon as TriangleAlertIcon,
} from '@solar-icons/svelte';
import { Toaster as Sonner, type ToasterProps as SonnerProps } from 'svelte-sonner';

let { ...restProps }: SonnerProps = $props();
</script>

<Sonner
	theme="light"
	class="toaster group"
	style="--normal-bg: var(--color-paper-raised); --normal-text: var(--color-ink); --normal-border: var(--color-line); --border-radius: 4px;"
	toastOptions={{
		classes: {
			toast: "cn-toast",
		},
	}}
	{...restProps}
>
	{#snippet loadingIcon()}
		<LoaderIcon class="size-4" size={16} />
	{/snippet}
	{#snippet successIcon()}
		<CircleCheckIcon class="size-4" size={16} />
	{/snippet}
	{#snippet errorIcon()}
		<OctagonXIcon class="size-4" size={16} />
	{/snippet}
	{#snippet infoIcon()}
		<InfoIcon class="size-4" size={16} />
	{/snippet}
	{#snippet warningIcon()}
		<TriangleAlertIcon class="size-4" size={16} />
	{/snippet}
</Sonner>
