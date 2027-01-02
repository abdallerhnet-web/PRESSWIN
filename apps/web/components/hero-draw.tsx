"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/components/i18n-provider";

const RAYS = 9;
const STEP_MS = 80;

/**
 * The hero's light fan with the half orb as its button. Pressing it runs a toy
 * draw across the rays. It makes no entry, calls no server and says so.
 */
export function HeroDraw({ children }: { children: ReactNode }) {
  const t = useT();
  const [lit, setLit] = useState<number | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function press() {
    if (running) return;
    const pick = crypto.getRandomValues(new Uint32Array(1))[0]! % RAYS;
    setWinner(null);
    const total = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : RAYS * 2 + pick;
    setRunning(total > 0);
    let step = 0;
    const move = () => {
      if (step >= total) {
        setLit(pick);
        setWinner(pick);
        setRunning(false);
        return;
      }
      setLit(step % RAYS);
      // Slows down over the last six rays.
      timer.current = setTimeout(move, STEP_MS + Math.max(0, step - (total - 6)) * 50);
      step += 1;
    };
    move();
  }

  return (
    <div className="flex flex-col items-center">
      <button type="button" onClick={press} aria-disabled={running} className="orb">
        {t("Press")}
      </button>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm font-semibold">
        {winner !== null ? t("Ray {n} wins this demo draw.", { n: winner + 1 }) : t("Press the button to try a demo draw.")}
      </p>
      <p className="mt-1 max-w-xs text-xs text-muted">{t("Demo only. No entry is made. Real draws use a public random number that anyone can check.")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
      {/* The rays meet at the top. Coordinates do not mirror in right-to-left languages. */}
      <svg aria-hidden viewBox="0 0 360 120" className="fan mt-8 w-full">
        {Array.from({ length: RAYS }, (_, i) => (
          <polygon key={i} points={`180,0 ${i * 40},120 ${(i + 1) * 40},120`} data-odd={i % 2 === 1} data-lit={i === lit} data-won={i === winner} />
        ))}
      </svg>
    </div>
  );
}
