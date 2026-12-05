"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { loginHref } from "@/lib/auth";

export function HeaderAccount() {
  const session = authClient.useSession();
  const signedIn = Boolean(session.data?.user);

  return (
    <Link
      href={signedIn ? "/dashboard" : loginHref("/dashboard")}
      className="hidden text-[13px] text-muted transition-colors hover:text-foreground sm:inline"
    >
      {signedIn ? "Console" : "Sign in"}
    </Link>
  );
}
