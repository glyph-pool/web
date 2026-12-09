<script lang="ts" generics="TData extends RowData">
import { createTable, FlexRender, type RowData } from '@tanstack/svelte-table';
import type { Snippet } from 'svelte';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '$lib/components/ui/table/index.js';
import { cn } from '$lib/utils.js';
import { type AppColumnDef, DATA_TABLE_FEATURES } from './features.js';

let {
  data,
  columns,
  label,
  empty,
  class: className,
  dense = false,
}: {
  data: TData[];
  columns: AppColumnDef<TData>[];
  label: string;
  empty?: Snippet;
  class?: string;
  dense?: boolean;
} = $props();

const table = createTable({
  features: DATA_TABLE_FEATURES,
  get columns() {
    return columns;
  },
  get data() {
    return data;
  },
});

const cellPadding = $derived(dense ? 'px-3 py-2' : 'px-3 py-3');
</script>

<Table class={cn('text-sm', className)} aria-label={label}>
	<TableHeader>
		{#each table.getHeaderGroups() as group (group.id)}
			<TableRow>
				{#each group.headers as header (header.id)}
					<TableHead scope="col" class={cellPadding}>
						{#if !header.isPlaceholder}
							<FlexRender {header} />
						{/if}
					</TableHead>
				{/each}
			</TableRow>
		{/each}
	</TableHeader>
	<TableBody>
		{#if table.getRowModel().rows.length === 0}
			<TableRow class="hover:bg-transparent">
				<TableCell colspan={columns.length} class="px-3 py-8">
					{@render empty?.()}
				</TableCell>
			</TableRow>
		{:else}
			{#each table.getRowModel().rows as row (row.id)}
				<TableRow>
					{#each row.getAllCells() as cell (cell.id)}
						<TableCell class={cellPadding}>
							<FlexRender {cell} />
						</TableCell>
					{/each}
				</TableRow>
			{/each}
		{/if}
	</TableBody>
</Table>
