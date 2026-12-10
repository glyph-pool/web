import { cn } from "@/lib/utils";

const HEADER_HEIGHTS = [
  3, 3, 4, 4, 6, 6, 8, 8, 6, 6, 4, 4, 3, 3, 5, 5, 9, 9, 7, 7, 4, 4, 3, 3, 6, 6, 10, 10, 7, 7, 4,
  4, 3, 3, 5, 5, 8, 8, 5, 5, 3, 3, 4, 4, 3, 3,
];

const FOOTER_HEIGHTS = [
  5, 5, 7, 7, 10, 10, 14, 14, 11, 11, 8, 8, 6, 6, 9, 9, 15, 15, 12, 12, 8, 8, 6, 6, 10, 10, 18, 18,
  13, 13, 9, 9, 6, 6, 8, 8, 12, 12, 9, 9, 6, 6, 5, 5, 7, 7,
];

/** A deterministic pixel-terrain edge. Decorative only. */
export function PixelTerrain({ variant = "header" }: { variant?: "header" | "footer" }) {
  const heights = variant === "footer" ? FOOTER_HEIGHTS : HEADER_HEIGHTS;

  return (
    <div
      className={cn("pixel-terrain", variant === "footer" && "pixel-terrain--footer")}
      aria-hidden="true"
    >
      {heights.map((height, index) => (
        <span key={index} className="pixel-terrain__cell" style={{ height }} />
      ))}
    </div>
  );
}
