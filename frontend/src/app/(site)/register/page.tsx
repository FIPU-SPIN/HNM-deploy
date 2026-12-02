import { redirect } from "next/navigation";
import { RegisterForm } from "@/legacy/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Registracija" };

export default async function Page({ searchParams }: PageProps<"/register">) {
  const { next } = await searchParams;
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (await getCurrentUser()) redirect(target);
  return <RegisterForm next={target} />;
}
