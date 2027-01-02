import type { ComponentProps, ReactNode } from "react";

const box = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-base text-foreground";

export function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return <label className="block text-sm font-semibold">{label}<input dir="auto" className={box} {...props} /></label>;
}
export function Area({ label, ...props }: ComponentProps<"textarea"> & { label: string }) {
  return <label className="block text-sm font-semibold">{label}<textarea dir="auto" rows={3} className={box} {...props} /></label>;
}
export function Select({ label, children, ...props }: ComponentProps<"select"> & { label: string; children: ReactNode }) {
  return <label className="block text-sm font-semibold">{label}<select className={box} {...props}>{children}</select></label>;
}
/** A labelled piece of user-written text, shown as written. */
export function Info({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd dir="auto" className="whitespace-pre-wrap break-words">{value}</dd>
    </div>
  );
}
