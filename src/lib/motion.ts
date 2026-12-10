import type { Variants } from "motion/react";

/** Shared motion language: one set of curves and durations for the whole app. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

export const DURATION = {
  press: 0.12,
  fast: 0.16,
  base: 0.22,
  overlay: 0.32,
} as const;

/**
 * Route change. Short, fast-out, and never a full-screen slide. Reduced motion
 * is handled by MotionConfig in PageTransition (opacity only).
 */
export const pageVariants: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: DURATION.base, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    transition: { duration: DURATION.fast, ease: EASE_OUT },
  },
};

/** Reduced-motion route change: keep the crossfade, drop movement. */
export const pageVariantsReduced: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURATION.fast, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: DURATION.press, ease: "easeOut" } },
};

/** Bulk action bar: comes up from the bottom edge, leaves the same way. */
export const bulkBarVariants: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", duration: 0.45, bounce: 0.18 },
  },
  exit: {
    opacity: 0,
    y: 12,
    scale: 0.98,
    transition: { duration: DURATION.fast, ease: EASE_OUT },
  },
};

/** Occasional card/list entrance. Stagger is decorative and never blocks input. */
export const staggerContainer: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.05, delayChildren: 0.02 } },
};

export const riseItem: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE_OUT },
  },
};
