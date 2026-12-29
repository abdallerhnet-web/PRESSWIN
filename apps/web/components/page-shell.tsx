import type { ReactNode } from "react";

interface PageShellProps {
  title: string;
  intro: string;
  children: ReactNode;
}

export function PageShell({ title, intro, children }: PageShellProps) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
      {/* dir="auto": a title can be a user's own text, in either direction. */}
      <h1 dir="auto" className="text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      <p dir="auto" className="mt-3 max-w-2xl text-muted">{intro}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
