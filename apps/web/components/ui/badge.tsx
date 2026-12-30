import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn("inline-flex -rotate-1 rounded-sm border-2 border-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent", className)}
      {...props}
    />
  );
}
