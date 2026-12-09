<script lang="ts">
import { Badge } from '$lib/components/ui/badge/index.js';
import type { Rig } from './types.js';

let { rig }: { rig: Rig } = $props();
</script>

<Badge variant={rig.revokedAt ? 'outline' : 'default'}>
	{rig.revokedAt ? 'Revoked' : 'Active'}
</Badge>
