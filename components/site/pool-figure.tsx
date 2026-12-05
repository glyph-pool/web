"use client";

import { Hub } from "@lucasmarkes/hairline/react";
import { useReducedMotion } from "motion/react";

export function PoolFigure() {
  const reduce = useReducedMotion();

  return (
    <div className="hairline-figure">
      <Hub
        theme="light"
        intensity={0.45}
        play={!reduce}
        label="A pool hub with miners connected"
        className="w-full"
      />
    </div>
  );
}
