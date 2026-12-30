import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Shimmer } from "@/components/magic/shimmer";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "press inline-flex min-h-12 items-center justify-center rounded-md px-6 text-center text-sm font-bold uppercase tracking-wide",
  {
    variants: {
      variant: {
        primary: "shine bg-accent text-accent-foreground hover:bg-accent/85",
        outline: "border-2 border-foreground text-foreground hover:bg-surface-raised",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

type ButtonLinkProps = ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>;

export function ButtonLink({ className, variant, children, ...props }: ButtonLinkProps) {
  const primary = (variant ?? "primary") === "primary";
  return (
    <Link className={cn(buttonVariants({ variant }), primary && "relative isolate overflow-hidden", className)} {...props}>
      {primary && <Shimmer />}
      {children}
    </Link>
  );
}
