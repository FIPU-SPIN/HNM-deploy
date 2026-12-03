import { RegisterForm } from "@/legacy/auth-forms";

export const metadata = { title: "Registracija" };

export default async function Page({ searchParams }: PageProps<"/register">) {
  const { next } = await searchParams;
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return <RegisterForm next={target} />;
}
