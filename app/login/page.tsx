import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the Glyph Pool operator console.",
};

export default function LoginPage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <Suspense fallback={<AuthFallback label="Preparing sign-in" />}>
        <AuthPage mode="login" />
      </Suspense>
      <SiteFooter />
    </>
  );
}

function AuthFallback({ label }: { label: string }) {
  return (
    <main id="main" className="shell">
      <div className="py-24">
        <p className="mono-label">{label}</p>
      </div>
    </main>
  );
}
