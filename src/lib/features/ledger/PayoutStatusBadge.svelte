<script lang="ts">
import { Badge } from '$lib/components/ui/badge/index.js';
import { formatStatus } from './format.js';
import type { PayoutStatus } from './types.js';

let { status }: { status: PayoutStatus } = $props();

const variant = $derived(
  status === 'paid'
    ? 'default'
    : status === 'approved'
      ? 'secondary'
      : status === 'cancelled'
        ? 'outline'
        : 'outline',
);
</script>

<Badge {variant}>{formatStatus(status)}</Badge>
