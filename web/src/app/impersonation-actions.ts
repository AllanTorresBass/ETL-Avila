"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@/lib/access";
import { beginImpersonation, endImpersonation } from "@/lib/impersonation-data";
import { getCurrentSessionHash, getCurrentUser } from "@/lib/session";

/** The cookie stays the same, so the root layout keeps the previous account until it is revalidated. */
function revealAccountChange() {
  revalidatePath("/", "layout");
}

export async function startImpersonation(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.actor || !can(user.permissions, "users.impersonate")) redirect("/usuarios?error=impersonar");
  const sessionHash = await getCurrentSessionHash();
  if (!sessionHash) redirect("/sign-in");
  const result = await beginImpersonation({
    sessionHash,
    subjectId: String(formData.get("id") || ""),
  });
  if (result.error) redirect(`/usuarios?error=${result.error}`);
  revealAccountChange();
  redirect(result.path);
}

export async function stopImpersonation() {
  const user = await getCurrentUser();
  const sessionHash = await getCurrentSessionHash();
  if (!user || !sessionHash) redirect("/sign-in");
  if (user.actor) {
    await endImpersonation({
      sessionHash,
      actorId: user.actor.id,
      subjectId: user.id,
    });
    revealAccountChange();
  }
  redirect("/usuarios");
}
