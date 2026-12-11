export const LOGIN_WINDOW_MINUTES = 15;
export const MAX_ATTEMPTS_PER_EMAIL = 5;
export const MAX_ATTEMPTS_PER_IP = 30;

export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = headers.get("x-real-ip")?.trim() || forwarded || "unknown";
  return ip.slice(0, 64);
}

export function isThrottled(counts: { byEmail: number; byIp: number }): boolean {
  return counts.byEmail > MAX_ATTEMPTS_PER_EMAIL || counts.byIp > MAX_ATTEMPTS_PER_IP;
}
