"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession } from "@/lib/auth";
import { backend } from "./data";

export type AuthState =
  | { error?: string; fields?: Record<string, string>; success?: { title: string; text: string; redirectTo: string } }
  | undefined;

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "/";
  // only allow same-site relative paths
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

// Admins of the original site signed in with a username, so accept either.
const loginSchema = z.object({
  email: z.string().trim().min(1, "Upišite e-adresu ili korisničko ime").max(200),
  password: z.string().min(1, "Upišite lozinku"),
});

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const fields = { email: String(formData.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const res = await (await backend()).login(parsed.data.email, parsed.data.password);
  if (!res.ok) return { error: res.error, fields };
  await createSession(res.token);
  // Like the original site: confirm in a modal, the form then navigates to `next`.
  return { success: { title: "Uspješna prijava!", text: "Dobrodošao natrag.", redirectTo: safeNext(formData.get("next")) } };
}

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Upišite ime (barem 2 znaka)").max(80),
    email: z.string().trim().toLowerCase().email("Neispravna e-adresa"),
    password: z.string().min(8, "Lozinka mora imati barem 8 znakova"),
    confirm: z.string().optional(),
  })
  .refine((d) => d.confirm === undefined || d.password === d.confirm, { message: "Lozinke se ne podudaraju", path: ["confirm"] });

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  const fields = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const res = await (await backend()).register(parsed.data.name, parsed.data.email, parsed.data.password);
  if (!res.ok) return { error: res.error, fields };
  await createSession(res.token);
  return { success: { title: "Uspješna registracija!", text: "Tvoj račun je izrađen i prijavljen si.", redirectTo: safeNext(formData.get("next")) } };
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
