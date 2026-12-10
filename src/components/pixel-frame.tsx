import { cn } from "@/lib/utils";

/** Flat panel with four pixel corner brackets. No elevation. */
export function PixelFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("pixel-frame", className)}>
      <span className="pixel-corner pixel-corner--tl" aria-hidden="true" />
      <span className="pixel-corner pixel-corner--tr" aria-hidden="true" />
      <span className="pixel-corner pixel-corner--bl" aria-hidden="true" />
      <span className="pixel-corner pixel-corner--br" aria-hidden="true" />
      {children}
    </div>
  );
}
