"use client";

import { useActionState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AuthState } from "@/lib/auth-state";

export interface Field {
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
}

interface AuthFormProps {
  action: (state: AuthState, form: FormData) => Promise<AuthState>;
  fields: readonly Field[];
  submitLabel: string;
  next?: string;
  notice?: string;
}

export function AuthForm({ action, fields, submitLabel, next, notice }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <Card className="max-w-md">
      <form action={formAction} className="flex flex-col gap-4">
        {next && <input type="hidden" name="next" value={next} />}
        {fields.map((field) => (
          <label key={field.name} className="flex flex-col gap-1 text-sm font-medium">
            {field.label}
            <input
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              defaultValue={state.values?.[field.name] ?? ""}
              required
              className="min-h-12 rounded-xl border border-border bg-background px-4 text-base"
            />
          </label>
        ))}
        <p role="alert" className="text-sm text-red-400 empty:hidden">{state.error ?? notice}</p>
        <p role="status" className="text-sm text-accent empty:hidden">{state.message}</p>
        <button type="submit" disabled={pending} className={buttonVariants()}>
          {pending ? "Please wait" : submitLabel}
        </button>
      </form>
    </Card>
  );
}
