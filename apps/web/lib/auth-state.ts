export interface AuthState {
  error?: string;
  message?: string;
  /** Echoed back so the form keeps what was typed. Never includes the password. */
  values?: Record<string, string>;
}
