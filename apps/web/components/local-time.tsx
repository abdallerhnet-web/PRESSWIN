"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/i18n-provider";
import { dateLocale } from "@/lib/i18n";

/** Shows UTC in the server HTML, then the viewer's own time zone. */
export function LocalTime({ iso }: { iso: string }) {
  const locale = useLocale();
  const [text, setText] = useState(() => `${new Date(iso).toISOString().slice(0, 16).replace("T", " ")} UTC`);
  useEffect(() => {
    setText(new Date(iso).toLocaleString(dateLocale(locale), { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }));
  }, [iso, locale]);
  return <time dateTime={iso}>{text}</time>;
}
