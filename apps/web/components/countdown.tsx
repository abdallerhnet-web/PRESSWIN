"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n-provider";
import { remaining } from "@/lib/countdown";

const UNITS = ["days", "hours", "minutes", "seconds"] as const;

/**
 * Counts down to the campaign's closing timestamp. The first render uses the
 * server's clock so server and browser markup match, then the device clock.
 * At zero it asks the server for the page again, once. It opens and closes nothing.
 */
export function Countdown({ closesAt, serverNow }: { closesAt: string; serverNow: number }) {
  const t = useT();
  const router = useRouter();
  const [now, setNow] = useState(serverNow);
  const wasOpen = useRef(remaining(closesAt, serverNow) !== null);

  useEffect(() => {
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (wasOpen.current && remaining(closesAt, current) === null) {
        wasOpen.current = false;
        router.refresh();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [closesAt, router]);

  const left = remaining(closesAt, now);
  return (
    <div role="timer" data-testid="countdown" className="mt-3">
      {left ? (
        <>
          <p className="text-sm text-muted">{t("Closes in")}</p>
          <dl className="mt-1 grid max-w-xs grid-cols-4 gap-2 text-center">
            {UNITS.map((unit) => (
              <div key={unit} className="flex flex-col-reverse rounded-lg border border-border px-1 py-2">
                <dt className="text-[0.7rem] text-muted">{t(unit)}</dt>
                <dd className="text-xl font-semibold tabular-nums">{String(left[unit]).padStart(2, "0")}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-xl font-semibold text-foreground">{t("CLOSED")}</p>
      )}
    </div>
  );
}
