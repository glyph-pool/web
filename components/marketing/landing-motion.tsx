"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "motion/react";

gsap.registerPlugin(ScrollTrigger);

export function LandingMotion() {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) {
      const progress = document.querySelector<HTMLElement>("[data-rail-progress]");
      if (progress) progress.style.transform = "scaleX(1)";
      return;
    }

    const context = gsap.context(() => {
      gsap.from("[data-hero-reveal]", {
        opacity: 0,
        y: 12,
        duration: 0.72,
        stagger: 0.055,
        ease: "power3.out",
        clearProps: "transform",
      });

      ScrollTrigger.batch("[data-reveal]", {
        start: "top 91%",
        once: true,
        onEnter: (batch) =>
          gsap.from(batch, {
            opacity: 0,
            y: 10,
            duration: 0.5,
            stagger: 0.05,
            ease: "power2.out",
            clearProps: "transform",
          }),
      });

      const progress = document.querySelector<HTMLElement>("[data-rail-progress]");
      if (progress) {
        gsap.to(progress, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: document.documentElement,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.35,
          },
        });
      }
    });

    return () => context.revert();
  }, [reduce]);

  return null;
}
