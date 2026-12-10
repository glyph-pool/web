import { AsciiSkeleton } from "ascii-reveal";

type LoadingVariant = "dashboard" | "rigs" | "payouts" | "ops" | "settings";

const HEADER_HEIGHT: Record<LoadingVariant, string> = {
  dashboard: "h-[90px] sm:h-[37px]",
  rigs: "h-[121px] sm:h-[68px]",
  payouts: "h-[90px] sm:h-[37px]",
  ops: "h-[136px] sm:h-[37px]",
  settings: "h-[86px] sm:h-[37px]",
};

function HeaderSkeleton({ variant }: { variant: LoadingVariant }) {
  return (
    <div className={`ascii-skeleton-header overflow-hidden ${HEADER_HEIGHT[variant]}`}>
      <AsciiSkeleton variant="scan" lines={2} widths={[230, 180]} animate className="w-full" />
    </div>
  );
}

function StatCardsSkeleton() {
  return (
    <section aria-label="Loading workspace summary" className="pixel-stat-grid">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="pixel-stat-card h-[116px] overflow-hidden sm:h-32"
          data-ascii="surface"
        >
          <AsciiSkeleton
            variant="scan"
            lines={1}
            widths={[86]}
            animate={index === 0}
            className="w-full"
          />
          <AsciiSkeleton variant="scan" lines={1} widths={[120]} className="mt-auto w-full" />
          <AsciiSkeleton variant="scan" lines={1} widths={[70]} className="w-full" />
        </div>
      ))}
    </section>
  );
}

function TableSkeleton({
  rows,
  headerHeight,
  rowHeightClass,
  toolbarClass,
  pager = false,
}: {
  rows: number;
  headerHeight: number;
  rowHeightClass: string;
  toolbarClass?: string;
  pager?: boolean;
}) {
  return (
    <div className="pixel-table overflow-hidden" data-ascii="surface">
      {toolbarClass ? (
        <div className={`ascii-skeleton-toolbar ${toolbarClass}`}>
          <AsciiSkeleton variant="scan" lines={2} widths={[190, 120]} className="w-full" />
        </div>
      ) : null}
      <div
        className="ascii-skeleton-thead"
        style={{ height: headerHeight }}
      >
        <AsciiSkeleton variant="scan" lines={1} widths={[260]} className="w-full" />
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={`ascii-skeleton-row ${rowHeightClass}`}>
          <AsciiSkeleton
            variant="scan"
            lines={1}
            widths={[[150, 120, 90][index % 3]]}
            className="w-full"
          />
        </div>
      ))}
      {pager ? (
        <div className="ascii-skeleton-pager h-[59px]">
          <AsciiSkeleton variant="scan" lines={1} widths={[130]} className="w-full" />
        </div>
      ) : null}
    </div>
  );
}

function PanelSkeleton({
  heightClass,
  titleWidth,
}: {
  heightClass: string;
  titleWidth: number;
}) {
  return (
    <div
      className={`pixel-panel overflow-hidden ${heightClass}`}
      data-ascii="surface"
    >
      <div className="pixel-panel-head">
        <AsciiSkeleton variant="scan" lines={1} widths={[titleWidth]} className="w-full" />
      </div>
      <div className="pixel-panel-body">
        <AsciiSkeleton variant="scan" lines={3} widths={[220, 180, 140]} className="w-full" />
      </div>
    </div>
  );
}

/** Layout-matched ASCII placeholder used by every app Suspense boundary. */
export function AppPageLoading({
  label,
  variant = "rigs",
}: {
  label: string;
  variant?: LoadingVariant;
}) {
  return (
    <div className="pixel-page" aria-busy="true">
      <span className="sr-only">{label}</span>
      <HeaderSkeleton variant={variant} />

      {variant === "dashboard" ? (
        <>
          <StatCardsSkeleton />
          <TableSkeleton
            rows={6}
            headerHeight={48}
            rowHeightClass="h-[54px]"
          />
        </>
      ) : variant === "rigs" ? (
        <TableSkeleton
          rows={10}
          headerHeight={46}
          rowHeightClass="h-[56px]"
          toolbarClass="h-[220px] sm:h-[97px]"
          pager
        />
      ) : variant === "payouts" ? (
        <>
          <PanelSkeleton heightClass="h-[184px] sm:h-[123px]" titleWidth={100} />
          <PanelSkeleton heightClass="h-[178px] sm:h-[136px]" titleWidth={120} />
          <TableSkeleton
            rows={4}
            headerHeight={48}
            rowHeightClass="h-[58px]"
            toolbarClass="h-[174px] sm:h-[97px]"
          />
        </>
      ) : variant === "settings" ? (
        <>
          <PanelSkeleton heightClass="h-[166px] sm:h-[144px]" titleWidth={90} />
          <PanelSkeleton heightClass="h-[95px] sm:h-[109px]" titleWidth={80} />
          <PanelSkeleton heightClass="h-[110px] sm:h-[124px]" titleWidth={120} />
        </>
      ) : (
        <>
          <PanelSkeleton heightClass="h-[448px] sm:h-[285px]" titleWidth={80} />
          <TableSkeleton
            rows={6}
            headerHeight={48}
            rowHeightClass="h-[63px] sm:h-[43px]"
          />
          <PanelSkeleton heightClass="h-[166px] sm:h-[144px]" titleWidth={90} />
          <PanelSkeleton heightClass="h-[208px] sm:h-[176px]" titleWidth={100} />
        </>
      )}
    </div>
  );
}
