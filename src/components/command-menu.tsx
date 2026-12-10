"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChartIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  DownloadIcon,
  ListCheckIcon,
  HomeIcon,
  LoginIcon,
  LogoutIcon,
  MagnifierIcon,
  ServerSquareIcon,
  SettingsIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "@solar-icons/react/outline";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { authClient } from "@/lib/auth-client";
import { signOutOfPool } from "@/lib/auth/sign-out";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export const OPEN_COMMAND_MENU_EVENT = "glyph-pool:open-command-menu";

const routes = [
  {
    href: "/dashboard",
    label: "Miner",
    keywords: ["dashboard", "home", "stats", "hashrate", "miner"],
    Icon: HomeIcon,
  },
  {
    href: "/rigs",
    label: "Workers",
    keywords: ["miners", "workers", "rigs", "machines", "devices"],
    Icon: ServerSquareIcon,
  },
  {
    href: "/payouts",
    label: "Payouts",
    keywords: ["earnings", "rewards", "balance", "history"],
    Icon: WalletIcon,
  },
  {
    href: "/ops",
    label: "Operations",
    keywords: ["admin", "pool", "monitoring", "status"],
    Icon: ShieldCheckIcon,
  },
  {
    href: "/ops/identities",
    label: "Operations · IDs",
    keywords: ["identities", "qualified", "operations", "mining"],
    Icon: ListCheckIcon,
  },
  {
    href: "/ops/candidates",
    label: "Operations · Candidates",
    keywords: ["shares", "candidates", "operations", "mining"],
    Icon: ServerSquareIcon,
  },
  {
    href: "/ops/progress",
    label: "Operations · Progress",
    keywords: ["progress", "epoch", "operations", "mining"],
    Icon: CheckCircleIcon,
  },
  {
    href: "/ops/scores",
    label: "Operations · Scores",
    keywords: ["scores", "threshold", "operations", "mining"],
    Icon: ChartIcon,
  },
  {
    href: "/settings",
    label: "Settings",
    keywords: ["account", "profile", "appearance", "theme", "security"],
    Icon: SettingsIcon,
  },
  {
    href: "/protocol",
    label: "Protocol",
    keywords: ["docs", "qubic", "specification", "mining"],
    Icon: DocumentTextIcon,
  },
  {
    href: "/download",
    label: "Download",
    keywords: ["miner", "install", "client", "setup"],
    Icon: DownloadIcon,
  },
  {
    href: "/login",
    label: "Sign in",
    keywords: ["login", "account", "authenticate"],
    Icon: LoginIcon,
  },
];

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.closest("[role='textbox']") !== null
  );
}

const subscribeToPlatform = () => () => {};

function useModKeyLabel() {
  const platform = useSyncExternalStore(
    subscribeToPlatform,
    () => navigator.platform,
    () => "",
  );

  return /Mac|iPhone|iPad|iPod/.test(platform) ? "⌘K" : "Ctrl K";
}

export function CommandMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const modKey = useModKeyLabel();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat) return;

      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }

      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        setOpen(true);
      }
    }

    function onOpenRequest() {
      setOpen(true);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_MENU_EVENT, onOpenRequest);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_MENU_EVENT, onOpenRequest);
    };
  }, []);

  const signedIn = Boolean(session?.user);

  async function onSignOut() {
    setOpen(false);
    const failure = await signOutOfPool();
    if (failure) {
      toast.error(failure);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages and actions…" aria-label="Search pages and actions" />
      <CommandList>
        <CommandEmpty>
          No results. Try “payouts”, “settings”, or “theme”.
        </CommandEmpty>

        <CommandGroup heading="Navigate">
          {routes.slice(0, 5).map(({ href, label, keywords, Icon }) => (
            <CommandItem
              key={href}
              value={label}
              keywords={keywords}
              onSelect={() => go(href)}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {pathname === href || pathname.startsWith(`${href}/`) ? (
                <CommandShortcut>Current</CommandShortcut>
              ) : null}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Site">
          {routes.slice(5).map(({ href, label, keywords, Icon }) => (
            <CommandItem
              key={href}
              value={label}
              keywords={keywords}
              onSelect={() => go(href)}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {pathname === href ? <CommandShortcut>Current</CommandShortcut> : null}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {signedIn ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Account">
              <CommandItem
                value="sign out"
                keywords={["logout", "exit", "session"]}
                onSelect={onSignOut}
                className="text-destructive data-[selected=true]:bg-destructive/10 data-[selected=true]:text-destructive data-[selected=true]:[&_svg]:text-destructive"
              >
                <LogoutIcon aria-hidden="true" />
                <span>Sign out</span>
              </CommandItem>
            </CommandGroup>
          </>
        ) : null}
      </CommandList>

      <div className="flex items-center justify-between gap-4 border-t border-border bg-muted/30 px-3.5 py-2 font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
        <span className="hidden sm:inline">↑↓ Navigate · ↵ Open · Esc Close</span>
        <span className="sm:hidden">↑↓ · ↵ · Esc</span>
        <span>{modKey}</span>
      </div>
    </CommandDialog>
  );
}

/**
 * Header-sized entry point. Dispatches a window event so it can live anywhere
 * in the tree without coupling to the menu's state.
 */
export function CommandMenuTrigger({
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const modKey = useModKeyLabel();

  return (
    <button
      type="button"
      data-slot="command-trigger"
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="dialog"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          window.dispatchEvent(new Event(OPEN_COMMAND_MENU_EVENT));
        }
      }}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-4 text-[13px] text-muted-foreground transition-colors hover:border-line-strong hover:text-foreground",
        className,
      )}
      {...props}
    >
      <MagnifierIcon size={15} aria-hidden="true" />
      <span>{children ?? "Search"}</span>
      <kbd className="ml-1 hidden items-center rounded-[3px] border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
        {modKey}
      </kbd>
    </button>
  );
}
