"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb } from "./db";
import { isUuid } from "@/lib/giveaway-input";

/** Takes a campaign out of the public lists, or puts it back. Deletes nothing. */
export async function setHidden(form: FormData): Promise<void> {
  const id = String(form.get("giveawayId") ?? "");
  const db = await adminDb();
  if (!db || !isUuid(id)) redirect("/admin");
  const { error } = await db.from("giveaways").update({ hidden: form.get("hidden") === "true" }).eq("id", id);
  if (error) console.error(`[admin] hide failed: ${error.code}`);
  revalidatePath("/");
  revalidatePath("/explore");
  redirect("/admin");
}
