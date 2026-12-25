import { redirect } from "next/navigation";

/** Accounts are created by the first X login. */
export default function RegisterPage() {
  redirect("/login");
}
