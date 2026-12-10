"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { toast } from "@/lib/toast";
import { authClient } from "@/lib/auth-client";
import { signOutOfPool } from "@/lib/auth/sign-out";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Props = {
  mobile?: boolean;
  onNavigate?: () => void;
  className?: string;
};

export function AccountActions({ mobile = false, onNavigate, className }: Props) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as
    | { name?: string; username?: string; displayUsername?: string; role?: string }
    | undefined;

  async function onSignOut() {
    const failure = await signOutOfPool();
    if (failure) {
      toast.error(failure);
      return;
    }
    onNavigate?.();
    router.push("/");
    router.refresh();
  }

  if (!user) {
    if (mobile) {
      return (
        <div className={cn("flex flex-col gap-2", className)}>
          <Link
            href="/login"
            onClick={onNavigate}
            className="flex min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-ink"
          >
            Sign in
          </Link>
          <Button asChild size="lg" className="w-full">
            <Link href="/register" onClick={onNavigate}>
              Create account
            </Link>
          </Button>
          {isPending ? <span className="sr-only">Checking session</span> : null}
        </div>
      );
    }

    return (
      <div className={cn("flex items-center gap-1", className)}>
        <Link href="/login" className="nav-link">
          Sign in
        </Link>
        <Button asChild size="lg" className="ml-1 px-4 text-[13px]">
          <Link href="/register">Create account</Link>
        </Button>
      </div>
    );
  }

  const username = user.username ?? user.displayUsername ?? user.name ?? "Account";
  const initials = username.slice(0, 2).toUpperCase();

  if (mobile) {
    return (
      <div className={cn("flex flex-col gap-1", className)}>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex min-h-11 items-center rounded-md px-3 text-sm text-foreground"
        >
          Dashboard
        </Link>
        <Link
          href="/settings"
          onClick={onNavigate}
          className="flex min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground"
        >
          Settings
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="flex min-h-11 items-center rounded-md px-3 text-left text-sm text-muted-foreground transition-colors hover:text-ink"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Link href="/dashboard" className="nav-link">
        Dashboard
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 rounded-md py-1.5 pr-2 pl-1.5 text-left transition-colors hover:bg-secondary/60"
            aria-label={`Account menu for ${username}`}
          >
            <Avatar size="sm">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <ChevronDown className="size-3.5 text-faint" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-56">
          <DropdownMenuLabel>
            <span className="block truncate text-[13px] font-medium text-foreground">
              {username}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground capitalize">
              {user.role ?? "user"}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => router.push("/dashboard")}>Overview</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/rigs")}>Workers</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/settings")}>Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onSignOut}>
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
