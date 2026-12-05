import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a Glyph Pool operator account.",
};

export default function SignupPage() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <Suspense fallback={<AuthFallback />}>
        <AuthPage mode="signup" />
      </Suspense>
      <SiteFooter />
    </>
  );
}

function AuthFallback() {
  return (
    <main id="main" className="shell">
      <div className="py-24">
        <p className="mono-label">Preparing registration</p>
      </div>
    </main>
  );
}
