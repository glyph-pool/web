<script lang="ts">
import { Avatar as AvatarPrimitive } from 'bits-ui';
import { cn } from '$lib/utils.js';

let {
  ref = $bindable(null),
  class: className,
  ...restProps
}: AvatarPrimitive.FallbackProps = $props();
</script>

<AvatarPrimitive.Fallback
	bind:ref
	data-slot="avatar-fallback"
	class={cn(
		"bg-ink-800 text-bone-100 rounded-none flex size-full items-center justify-center font-mono text-sm group-data-[size=sm]/avatar:text-xs",
		className
	)}
	{...restProps}
/>
