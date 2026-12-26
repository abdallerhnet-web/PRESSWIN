/** X login result handling, with safe diagnostics. Never put codes, tokens or cookie values in a log. */

/** The only error references the login page will show. */
export const LOGIN_ERRORS = {
  "X-START": "Login could not be started.",
  "X-DENIED": "Access was not authorized on X.",
  "X-STATE": "The login link expired or was already used. Start again from this page.",
  "X-PROVIDER": "X or the login service rejected the request.",
  "X-NOCODE": "The return from X carried no login code.",
  "X-NOCOOKIE": "This browser did not have the login cookie. Start and finish login in the same browser.",
  "X-EXCHANGE": "The login code could not be turned into a session.",
  "X-REFRESH": "The session could not be refreshed.",
  "X-CONFIG": "Login is not configured.",
  "X-UNKNOWN": "Unknown login error.",
} as const;

export type LoginErrorRef = keyof typeof LOGIN_ERRORS;

export function toLoginErrorRef(value: string): LoginErrorRef {
  return Object.hasOwn(LOGIN_ERRORS, value) ? (value as LoginErrorRef) : "X-UNKNOWN";
}

type AuthResult = Promise<{ error: unknown }>;

export interface CallbackAuthClient {
  auth: {
    exchangeCodeForSession(code: string): AuthResult;
    refreshSession(): AuthResult;
  };
}

export type CallbackStage = "start" | "provider" | "config" | "missing_code" | "exchange" | "refresh";

export interface LoginDiagnostic {
  ref: LoginErrorRef;
  stage: CallbackStage;
  name?: string;
  message?: string;
  code?: string;
  status?: number;
  [context: string]: string | number | boolean | undefined;
}

/** Strips line breaks and anything long enough to be a code, token or secret. */
export function scrub(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/(code|access_token|refresh_token|token|secret|verifier|state)=[^&\s]+/gi, "$1=[redacted]")
    .replace(/[A-Za-z0-9+/_.~-]{24,}/g, (word) => (/^[A-Za-z_]+$/.test(word) ? word : "[redacted]"))
    .slice(0, 200);
}

export function describeError(ref: LoginErrorRef, stage: CallbackStage, error: unknown): LoginDiagnostic {
  const e = (error ?? {}) as { name?: unknown; message?: unknown; code?: unknown; status?: unknown };
  return {
    ref,
    stage,
    name: scrub(e.name),
    message: scrub(e.message),
    code: scrub(e.code),
    status: typeof e.status === "number" ? e.status : undefined,
  };
}

export function logLoginFailure(diagnostic: LoginDiagnostic): void {
  console.error(`[auth] X login failed ${JSON.stringify(diagnostic)}`);
}

/** Returns null on success, otherwise what went wrong. */
export async function completeXLogin(
  params: URLSearchParams,
  supabase: CallbackAuthClient | null,
): Promise<LoginDiagnostic | null> {
  const error = params.get("error");
  const errorCode = params.get("error_code");
  if (error || errorCode) {
    const ref: LoginErrorRef = /state|flow_state/.test(errorCode ?? "")
      ? "X-STATE"
      : error === "access_denied"
        ? "X-DENIED"
        : "X-PROVIDER";
    return describeError(ref, "provider", {
      name: error,
      code: errorCode,
      message: params.get("error_description"),
    });
  }
  if (!supabase) return { ref: "X-CONFIG", stage: "config" };

  const code = params.get("code");
  if (!code) return { ref: "X-NOCODE", stage: "missing_code" };

  let stage: "exchange" | "refresh" = "exchange";
  try {
    let result = await supabase.auth.exchangeCodeForSession(code);
    if (!result.error) {
      // The first session carries X access and refresh tokens. PRESSWIN does not use them,
      // so replace it at once with a refreshed session, which does not contain them.
      stage = "refresh";
      result = await supabase.auth.refreshSession();
    }
    return result.error ? failure(stage, result.error) : null;
  } catch (thrown) {
    return failure(stage, thrown);
  }
}

function failure(stage: "exchange" | "refresh", error: unknown): LoginDiagnostic {
  const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown };
  const text = `${String(name)} ${String(code)}`;
  let ref: LoginErrorRef = stage === "exchange" ? "X-EXCHANGE" : "X-REFRESH";
  if (/PKCECodeVerifierMissing|code_verifier_not_found/.test(text)) ref = "X-NOCOOKIE";
  else if (/flow_state|bad_oauth_state/.test(text)) ref = "X-STATE";
  return describeError(ref, stage, error);
}
