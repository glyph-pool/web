import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wrap flex h-16 items-center">
        <Link href="/" aria-label="Glyph Pool home">
          <BrandMark />
        </Link>
      </header>
      <main id="main" className="wrap flex flex-1 flex-col justify-center py-24">
        <p className="font-mono text-[12px] text-faint">404</p>
        <h1 className="display mt-4 max-w-[16ch] text-[clamp(2.4rem,6vw,4rem)] text-foreground">
          This page is not in the pool.
        </h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
          The address may have changed, or the page may not exist yet.
        </p>
        <div className="mt-8">
          <Button asChild size="lg" className="h-11 px-5 text-sm">
            <Link href="/">Back to the site</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
