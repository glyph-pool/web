"use client";

import type { RowData } from "@tanstack/react-table";
import { useTable } from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { DATA_TABLE_FEATURES, type AppColumnDef } from "./features";

type DataTableProps<TData extends RowData> = {
  data: TData[];
  columns: AppColumnDef<TData>[];
  label: string;
  empty?: ReactNode;
  className?: string;
  dense?: boolean;
  pageSize?: number;
  toolbar?: ReactNode;
  selection?: {
    selectedIds: ReadonlySet<string>;
    onChange: (next: Set<string>) => void;
    getId: (row: TData) => string;
    rowLabel?: (row: TData) => string;
  };
  sortable?: boolean;
};

type SortState = { id: string; desc: boolean } | null;

type SortableValue = string | number | bigint | null;

type SortMeta<TData> = { sortValue?: (row: TData) => SortableValue };

function SelectAllCheckbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      className="pixel-checkbox"
      checked={checked}
      aria-label="Select all rows on this page"
      onChange={onChange}
    />
  );
}

/**
 * The app's only table frame: a full-width HUD panel with a sticky pixel
 * header, roomy rows and an optional client-side pager. Empty results render
 * a plain sentence instead of fake rows.
 */
export function DataTable<TData extends RowData>({
  data,
  columns,
  label,
  empty,
  className,
  dense = false,
  pageSize,
  toolbar,
  selection,
  sortable = false,
}: DataTableProps<TData>) {
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<SortState>(null);
  const cellPadding = dense ? "px-4 py-3" : "px-4 py-4 sm:px-5";

  const sortedData = useMemo(() => {
    if (!sort) return data;
    const column = columns.find((entry) => entry.id === sort.id);
    const read = (column?.meta as SortMeta<TData> | undefined)?.sortValue;
    if (!read) return data;
    return data
      .map((row, index) => ({ row, index, value: read(row) }))
      .sort((left, right) => {
        const a = left.value;
        const b = right.value;
        if (a === b) return left.index - right.index;
        if (a === null) return 1;
        if (b === null) return -1;
        const compared =
          typeof a === "bigint" || typeof b === "bigint"
            ? Number(BigInt(a) - BigInt(b))
            : a < b
              ? -1
              : 1;
        return sort.desc ? -compared : compared;
      })
      .map((entry) => entry.row);
  }, [columns, data, sort]);

  const pageCount = pageSize ? Math.max(1, Math.ceil(sortedData.length / pageSize)) : 1;
  const currentPage = Math.min(page, pageCount - 1);
  const pagedData = useMemo(
    () =>
      pageSize
        ? sortedData.slice(currentPage * pageSize, currentPage * pageSize + pageSize)
        : sortedData,
    [currentPage, pageSize, sortedData],
  );

  const table = useTable({ features: DATA_TABLE_FEATURES, columns, data: pagedData });
  const onSort = (id: string) => {
    setPage(0);
    setSort((current) =>
      current?.id === id ? (current.desc ? null : { id, desc: true }) : { id, desc: false },
    );
  };
  const rowCount = table.getRowModel().rows.length;
  const pageRows = table.getRowModel().rows;
  const pageIds = selection ? pageRows.map((row) => selection.getId(row.original)) : [];
  const selectedOnPage = pageIds.filter((id) => selection?.selectedIds.has(id)).length;
  const allOnPageSelected = pageIds.length > 0 && selectedOnPage === pageIds.length;
  const someOnPageSelected = selectedOnPage > 0 && !allOnPageSelected;

  function toggleAllOnPage(): void {
    if (!selection) return;
    const next = new Set(selection.selectedIds);
    if (allOnPageSelected) {
      for (const id of pageIds) next.delete(id);
    } else {
      for (const id of pageIds) next.add(id);
    }
    selection.onChange(next);
  }

  function toggleRow(id: string): void {
    if (!selection) return;
    const next = new Set(selection.selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selection.onChange(next);
  }
  const firstRow = data.length === 0 ? 0 : currentPage * (pageSize ?? data.length) + 1;
  const lastRow = pageSize ? Math.min(data.length, (currentPage + 1) * pageSize) : data.length;

  return (
    <div data-ascii="surface" className={cn("pixel-table", className)}>
      {toolbar}
      <Table className="text-sm" aria-label={label}>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {selection ? (
                <TableHead className="w-12 px-4" scope="col">
                  <SelectAllCheckbox
                    checked={allOnPageSelected}
                    indeterminate={someOnPageSelected}
                    onChange={toggleAllOnPage}
                  />
                </TableHead>
              ) : null}
              {group.headers.map((header) => {
                const column = header.column;
                const canSort =
                  sortable &&
                  Boolean((column.columnDef.meta as SortMeta<TData> | undefined)?.sortValue);
                const active = sort?.id === column.id;
                return (
                  <TableHead
                    key={header.id}
                    scope="col"
                    className={cellPadding}
                    aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        className="pixel-sort"
                        onClick={() => onSort(column.id)}
                      >
                        <table.FlexRender header={header} />
                        <span aria-hidden="true">{active ? (sort.desc ? "↓" : "↑") : "↕"}</span>
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rowCount === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length + (selection ? 1 : 0)}
                className="px-4 py-14"
              >
                {empty ?? <p>Nothing to show.</p>}
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {selection ? (
                  <TableCell className="w-12 px-4">
                    <input
                      type="checkbox"
                      className="pixel-checkbox"
                      checked={selection.selectedIds.has(selection.getId(row.original))}
                      aria-label={`Select ${selection.rowLabel?.(row.original) ?? "row"}`}
                      onChange={() => toggleRow(selection.getId(row.original))}
                    />
                  </TableCell>
                ) : null}
                {row
                  .getAllCells()
                  .map((cell) => (
                    <TableCell key={cell.id} className={cellPadding}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {pageSize && data.length > pageSize ? (
        <div className="pixel-pager">
          <span>
            {firstRow}–{lastRow} / {data.length}
          </span>
          <div className="pixel-pager-controls">
            <button
              type="button"
              className="pixel-row-action"
              onClick={() => setPage(Math.max(0, currentPage - 1))}
              disabled={currentPage === 0}
            >
              Prev
            </button>
            <span>
              Page {currentPage + 1} / {pageCount}
            </span>
            <button
              type="button"
              className="pixel-row-action"
              onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))}
              disabled={currentPage >= pageCount - 1}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
