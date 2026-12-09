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
	theme="dark"
	class="toaster group"
	style="--normal-bg: var(--color-ink-900); --normal-text: var(--color-bone-100); --normal-border: var(--color-line); --border-radius: 0px;"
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
