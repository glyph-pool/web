"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

type AnimatedDialogProps = {
  trigger: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
};

export function AnimatedDialog({ trigger, title, description, children }: AnimatedDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [present, setPresent] = React.useState(false);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    if (open) setPresent(true);
  }, [open]);

  function change(next: boolean) {
    setOpen(next);
    setPresent(next);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={change}>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <AnimatePresence>
        {present && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-ink/18"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild forceMount>
              <motion.div
                className="fixed left-1/2 top-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[560px] -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto border border-line bg-surface p-6 outline-none"
                initial={reduce ? false : { opacity: 0, y: 8, scale: 0.995 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: 6, scale: 0.995 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="pr-8">
                  <DialogPrimitive.Title className="text-[20px] font-medium tracking-[-0.025em]">
                    {title}
                  </DialogPrimitive.Title>
                  {description ? (
                    <DialogPrimitive.Description className="mt-2 text-[12.5px] leading-relaxed text-muted">
                      {description}
                    </DialogPrimitive.Description>
                  ) : null}
                </div>

                <DialogPrimitive.Close
                  aria-label="Close"
                  className="absolute right-4 top-4 text-muted transition-colors hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </DialogPrimitive.Close>

                {children}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
