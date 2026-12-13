import type { SessionActor } from "@/lib/session-db";

/** True while this request is the viewed account, not the signed-in admin. */
export function viewingAnotherAccount(actor: SessionActor | null): boolean {
  return actor !== null;
}

/**
 * A password change on your own account replaces the cookie.
 * The same save while viewing someone else must keep the admin session.
 */
export function shouldMintSession(rotateSession: boolean, impersonating: boolean): boolean {
  return rotateSession && !impersonating;
}
