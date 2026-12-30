import type { ReactNode } from "react";

/** Remounts on every navigation, so each page eases in. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-in">{children}</div>;
}
