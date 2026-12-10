"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { toast } from "@/lib/toast";
import { signOutOfPool } from "@/lib/auth/sign-out";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AppAccountMenu({ username, role }: { username: string; role: string }) {
  const router = useRouter();
  const initials = username.slice(0, 2).toUpperCase();

  async function onSignOut() {
    const failure = await signOutOfPool();
    if (failure) {
      toast.error(failure);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="pixel-account-trigger"
          aria-label={`Account menu for ${username}`}
        >
          <Avatar size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-32 truncate text-[12px] font-medium text-foreground sm:block">
            {username}
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-faint" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="pixel-menu w-60">
        <DropdownMenuLabel>
          <span className="block truncate text-[12px] font-medium tracking-[0.04em] text-foreground">
            {username}
          </span>
          <span className="mt-1 block truncate text-[11px] text-muted-foreground capitalize">
            {role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/dashboard")}>Dashboard</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings")}>Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onSignOut}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
