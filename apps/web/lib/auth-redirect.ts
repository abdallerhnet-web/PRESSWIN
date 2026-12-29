export const NEXT_COOKIE = "presswin-next";

/** Allows only paths on this site, to prevent open redirects. */
export function safeNextPath(value: FormDataEntryValue | string | null | undefined): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/dashboard";
  // URL parsing drops tabs and newlines, which would turn "/<tab>/host" into another site.
  if (value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/dashboard";
  return value;
}
