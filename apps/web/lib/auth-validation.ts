export interface Registration {
  email: string;
  password: string;
  username: string;
  displayName: string;
}

const text = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export function parseCredentials(form: FormData): { email: string; password: string } {
  return { email: text(form, "email").trim(), password: text(form, "password") };
}

export function parseRegistration(form: FormData): Registration | { error: string } {
  const { email, password } = parseCredentials(form);
  const username = text(form, "username").trim().toLowerCase();
  const displayName = text(form, "displayName").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (!/^[a-z0-9_]{3,30}$/.test(username) || username.startsWith("user_")) {
    return { error: "Username: 3 to 30 letters, numbers or underscores, not starting with user_." };
  }
  if (displayName.length < 1 || displayName.length > 60) {
    return { error: "Display name: 1 to 60 characters." };
  }
  return { email, password, username, displayName };
}

/** Allows only paths on this site, to prevent open redirects. */
export function safeNextPath(value: FormDataEntryValue | string | null | undefined): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/dashboard";
  if (value.startsWith("//") || value.includes("\\")) return "/dashboard";
  return value;
}
