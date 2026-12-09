<script lang="ts">
import type { OpsOverview } from './overview.js';
import RecentUsers from './RecentUsers.svelte';
import StatGrid from './StatGrid.svelte';
import SystemPanel from './SystemPanel.svelte';

let { overview, fetchedAt }: { overview: OpsOverview; fetchedAt: string } = $props();
</script>

<StatGrid {overview} {fetchedAt} />
<SystemPanel system={overview.system} />
<RecentUsers users={overview.recentUsers} />
