import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn("inline-flex rounded-full border border-border bg-surface px-3 py-1 text-sm font-semibold text-foreground", className)}
      {...props}
    />
  );
}
