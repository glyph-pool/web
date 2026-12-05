import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="shell">
        <div className="mx-auto max-w-[760px] py-24">
          <p className="mono-label">404 / not found</p>
          <h1 className="display mt-4">No ledger row here.</h1>
          <p className="lede mt-6">
            The page does not exist. The pool summary, downloads, and console are still on the main ledger.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/">Back to the pool</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/download">Downloads</Link>
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
