import { cn } from "@/lib/utils";

const PALETTE = ["#f5f7f7", "#cbd0d5", "#8a929a", "#4a535c", "#2a3138", "#6e7780"];

const fNV = (value: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/**
 * Deterministic rig mark: a squircle filled with a hash-derived gradient.
 * Same worker id and name always produce the same angle and colors.
 */
export function WorkerIdenticon({
  rigId,
  name,
  size = 22,
  className,
}: {
  rigId: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const hash = fNV(`${rigId}:${name}`);
  const first = PALETTE[hash % PALETTE.length];
  const second = PALETTE[(hash >>> 7) % PALETTE.length];
  const third = PALETTE[(hash >>> 15) % PALETTE.length];
  const angle = hash % 360;
  const midStop = 42 + ((hash >>> 9) % 22);
  const useThird = ((hash >>> 21) & 1) === 1;
  const gradient = useThird
    ? `linear-gradient(${angle}deg, ${first} 0%, ${second} ${midStop}%, ${third} 100%)`
    : `linear-gradient(${angle}deg, ${first} 0%, ${second} 100%)`;

  return (
    <span
      className={cn("rig-identicon", className)}
      style={{ width: size, height: size, backgroundImage: gradient }}
      data-ascii="fade"
      role="img"
      aria-label={`Identicon for ${name}`}
    />
  );
}
