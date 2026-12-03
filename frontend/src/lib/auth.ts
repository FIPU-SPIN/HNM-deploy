import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { backend, type SessionUser } from "@/server/data";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "./session-cookie";

export type { SessionUser };

/** Stores the token issued by the active backend (our JWT locally, the Express JWT otherwise). */
/**
 * Whether the browser reached us over HTTPS. A `Secure` cookie sent over plain HTTP is
 * silently dropped by the browser (naglasci.unipu.hr is served over HTTP), so the flag must
 * follow the real protocol. COOKIE_SECURE=true|false overrides the detection.
 */
async function isHttps() {
  if (process.env.COOKIE_SECURE) return process.env.COOKIE_SECURE === "true";
  const h = await headers();
  const proto = h.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return (h.get("origin") ?? h.get("referer") ?? "").startsWith("https://");
}

export async function createSession(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isHttps(),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Current user, re-validated against the backend once per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return (await backend()).me(token);
});

export async function requireUser(next = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/nemate-pristup");
  return user;
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function assertAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("Nedovoljna prava pristupa.");
  return user;
}
