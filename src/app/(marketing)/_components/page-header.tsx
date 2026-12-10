import type { ReactNode } from "react";

/** Marketing page title block. Status metadata sits below the lede, never as an eyebrow. */
export function MarketingPageHeader({
  title,
  description,
  meta,
}: {
  title: string;
  description?: string;
  meta?: ReactNode;
}) {
  return (
    <header>
      <h1 className="display max-w-[20ch] text-[clamp(2.4rem,5vw,3.6rem)] text-foreground">
        {title}
      </h1>
      {description ? (
        <p className="mt-6 max-w-[40rem] text-[16px] leading-[1.75] text-muted-foreground sm:text-[17px]">
          {description}
        </p>
      ) : null}
      {meta ? <div className="mt-6">{meta}</div> : null}
    </header>
  );
}
