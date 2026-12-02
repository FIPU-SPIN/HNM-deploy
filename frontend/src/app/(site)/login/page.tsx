import { redirect } from "next/navigation";
import { LoginForm } from "@/legacy/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Prijava" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (await getCurrentUser()) redirect(target);
  return <LoginForm next={target} />;
}
