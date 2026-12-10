import Link from "next/link";
import {
  ChartIcon,
  CheckCircleIcon,
  ListCheckIcon,
  ServerSquareIcon,
  ShieldCheckIcon,
} from "@solar-icons/react/outline";

import { cn } from "@/lib/utils";

const tabs = [
  { href: "/ops", label: "Overview", Icon: ShieldCheckIcon },
  { href: "/ops/identities", label: "IDs", Icon: ListCheckIcon },
  { href: "/ops/candidates", label: "Candidates", Icon: ServerSquareIcon },
  { href: "/ops/progress", label: "Progress", Icon: CheckCircleIcon },
  { href: "/ops/scores", label: "Scores", Icon: ChartIcon },
  { href: "/ops/services", label: "Services", Icon: ServerSquareIcon },
];

export function OpsSectionNav({ active }: { active: string }) {
  return (
    <nav aria-label="Operations sections" className="flex flex-wrap gap-1">
      {tabs.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === href ? "page" : undefined}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            active === href && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
          )}
        >
          <Icon size={14} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
