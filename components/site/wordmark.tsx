import { cn } from "cn";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.02em]", className)}>
      <svg
        className="size-[22px] shrink-0"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M12 1.5 22.5 12 12 22.5 1.5 12Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path d="M12 8 16 12 12 16 8 12Z" fill="currentColor" />
      </svg>
      <span>Glyph Pool</span>
    </span>
  );
}
