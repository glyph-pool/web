import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { PageTransition } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main
        id="main"
        className="flex flex-1 items-center justify-center px-5 py-16 sm:px-6 sm:py-24"
      >
        <div className="w-full max-w-[27rem]">
          <div className="mb-10 flex justify-center sm:mb-11">
            <Link
              href="/"
              aria-label="Glyph Pool home"
              className="inline-flex items-center rounded-lg focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            >
              <BrandMark size={30} />
            </Link>
          </div>

          <PageTransition className="w-full">{children}</PageTransition>

          <div className="mt-8 flex justify-center sm:mt-9">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] text-faint transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
            >
              <span aria-hidden="true">←</span>
              Back to home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
