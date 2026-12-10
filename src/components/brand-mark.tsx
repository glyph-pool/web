import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  size?: number;
  showWordmark?: boolean;
  className?: string;
};

/**
 * The original Glyph mark on the near-black canvas. The same artwork is used
 * for the favicon and the app icon; do not redraw it as a generic glyph.
 */
export function BrandMark({ size = 26, showWordmark = true, className }: BrandMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src="/brand/glyph-on-dark.png"
        alt=""
        width={size}
        height={size}
        className="shrink-0"
        style={{ width: size, height: size }}
      />
      {showWordmark ? (
        <span className="text-[15px] leading-none font-medium tracking-[-0.02em] text-ink">
          Glyph Pool
        </span>
      ) : null}
    </span>
  );
}
