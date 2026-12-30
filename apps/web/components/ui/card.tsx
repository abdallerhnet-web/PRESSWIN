import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("card rounded-md border border-border bg-surface p-6 shadow-[4px_4px_0] shadow-foreground/15", className)}
      {...props}
    />
  );
}
