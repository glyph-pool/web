import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  aside,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 pb-12">
      {aside ? <div className="flex flex-wrap items-center gap-3">{aside}</div> : null}
      <h1 className="max-w-[18ch] text-[2rem] leading-[1.02] font-medium tracking-[-0.04em] text-foreground sm:text-[2.75rem]">
        {title}
      </h1>
      {description ? (
        <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
      ) : null}
    </header>
  );
}
