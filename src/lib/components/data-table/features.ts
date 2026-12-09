import {
  type ColumnDef,
  createColumnHelper,
  type RowData,
  tableFeatures,
} from '@tanstack/svelte-table';

/** One feature set shared by every app table and its column definitions. */
export const DATA_TABLE_FEATURES = tableFeatures({});

export type AppColumnDef<TData extends RowData> = ColumnDef<
  typeof DATA_TABLE_FEATURES,
  TData,
  unknown
>;

export type DataTableColumn<TData extends RowData> = AppColumnDef<TData>;

export function columnHelper<TData extends RowData>() {
  return createColumnHelper<typeof DATA_TABLE_FEATURES, TData>();
}
