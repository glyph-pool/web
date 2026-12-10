"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  label: string;
  type: string;
  /** Adds a show/hide control for password inputs. */
  revealable?: boolean;
};

export function AuthField({
  label,
  type,
  revealable = false,
  id,
  className,
  ...props
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const inputType = revealable && revealed ? "text" : type;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-ink-soft">
        {label}
      </Label>

      <div className="relative">
        <Input
          id={id}
          type={inputType}
          className={cn("text-[15px]", revealable && "pr-12", className)}
          {...props}
        />
        {revealable ? (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            className="absolute top-1/2 right-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-faint transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {revealed ? (
              <EyeOff className="size-[17px]" aria-hidden="true" />
            ) : (
              <Eye className="size-[17px]" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
