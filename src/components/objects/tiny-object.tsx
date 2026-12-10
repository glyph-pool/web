import Image from "next/image";
import { cn } from "@/lib/utils";

export const TINY_OBJECT_NAMES = ["rig", "cpu", "gpu", "asic"] as const;

export type TinyObjectName = (typeof TINY_OBJECT_NAMES)[number];

export type TinyObjectProps = {
  name: TinyObjectName;
  /** Rendered edge length in CSS pixels. 256 px art below 192, 512 above. */
  size?: number;
  className?: string;
};

const SOURCES: Record<TinyObjectName, { small: string; large: string }> = {
  rig: { small: "/assets/objects/rig-256.png", large: "/assets/objects/rig-512.png" },
  cpu: { small: "/assets/objects/cpu-256.png", large: "/assets/objects/cpu-512.png" },
  gpu: { small: "/assets/objects/gpu-256.png", large: "/assets/objects/gpu-512.png" },
  asic: { small: "/assets/objects/asic-256.png", large: "/assets/objects/asic-512.png" },
};

/**
 * A decorative isometric object render for cards, empty states, and headers.
 *
 * The PNGs are transparent, monochrome studio renders; the alt is empty and the
 * image is hidden from assistive technology because the surrounding copy
 * carries the meaning. Use the matching `-mask.png` asset (white on
 * transparent) with `mask-image` when a flat silhouette is wanted instead.
 */
export function TinyObject({ name, size = 64, className }: TinyObjectProps) {
  const source = SOURCES[name];
  return (
    <Image
      src={size >= 192 ? source.large : source.small}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      data-tiny-object={name}
      className={cn("shrink-0 select-none object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
