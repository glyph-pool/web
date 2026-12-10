import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in · Glyph Pool",
  description: "Sign in to Glyph Pool with your username and password.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[29rem]" />}>
      <LoginForm />
    </Suspense>
  );
}
