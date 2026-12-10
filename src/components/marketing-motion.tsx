"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Restrained page motion: one entrance for the hero and short scroll reveals.
 * Nothing pins, scrubs, or moves with the scroll. Reduced motion skips all of
 * it, and the page stays visible when GSAP never runs.
 */
export function MarketingMotion() {
  const pathname = usePathname();

  useIsomorphicLayoutEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      const entering = gsap.utils.toArray<HTMLElement>("[data-enter]");
      const revealing = gsap.utils.toArray<HTMLElement>("[data-reveal]");

      // Set the start state inline before paint; CSS never owns the animation.
      if (entering.length > 0) gsap.set(entering, { opacity: 0, y: 16 });
      if (revealing.length > 0) gsap.set(revealing, { opacity: 0, y: 18 });

      if (entering.length > 0) {
        gsap.to(entering, {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          delay: 0.05,
        });
      }

      for (const element of revealing) {
        gsap.to(element, {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            once: true,
          },
        });
      }
    }, main);

    return () => {
      context.revert();
    };
  }, [pathname]);

  return null;
}
