"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useT } from "@/components/i18n-provider";

const DOTS = 24;
const STEP_MS = 60;

/** A toy draw on the home page. It makes no entry, calls no server and says so. */
export function PressDraw() {
  const t = useT();
  const [lit, setLit] = useState<number | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function press() {
    if (running) return;
    const pick = crypto.getRandomValues(new Uint32Array(1))[0]! % DOTS;
    setWinner(null);
    const total = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : DOTS + pick;
    setRunning(total > 0);
    let step = 0;
    const move = () => {
      if (step >= total) {
        setLit(pick);
        setWinner(pick);
        setRunning(false);
        return;
      }
      setLit(step % DOTS);
      // Slows down over the last ten dots.
      timer.current = setTimeout(move, STEP_MS + Math.max(0, step - (total - 10)) * 30);
      step += 1;
    };
    move();
  }

  return (
    <div className="flex flex-col items-center">
      <div className="draw-ring">
        {Array.from({ length: DOTS }, (_, i) => (
          <span key={i} aria-hidden className="draw-dot" data-lit={i === lit} data-won={i === winner} style={{ "--i": i } as CSSProperties} />
        ))}
        <button type="button" onClick={press} aria-disabled={running} className="press-button">
          {t("Press")}
        </button>
      </div>
      <p aria-live="polite" className="mt-4 min-h-6 text-center font-semibold">
        {winner !== null ? t("Dot {n} wins this demo draw.", { n: winner + 1 }) : t("Press the button to try a demo draw.")}
      </p>
      <p className="mt-1 max-w-xs text-center text-xs text-muted">{t("Demo only. No entry is made. Real draws use a public random number that anyone can check.")}</p>
    </div>
  );
}
