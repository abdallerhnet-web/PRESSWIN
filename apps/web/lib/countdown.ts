/** Display only. The server, database and contract decide whether a campaign is open. */
export interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * Time from `now` (ms since 1970, the same in every time zone) to the closing
 * timestamp. Null once the closing time is reached.
 */
export function remaining(closesAtIso: string, now: number): TimeLeft | null {
  const ms = Date.parse(closesAtIso) - now;
  if (!(ms > 0)) return null;
  const total = Math.ceil(ms / 1000);
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
}
