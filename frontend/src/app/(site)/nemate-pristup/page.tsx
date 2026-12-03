import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Nemate pristup" };

/** Shown instead of a silent redirect when a signed-in user without admin rights opens /admin. */
export default async function NoAccessPage() {
  const user = await getCurrentUser();
  return (
    <main className="bodydruga" style={{ textAlign: "center", padding: "60px 20px" }}>
      <h1 className="glavni-naslov">Nemate administratorska prava</h1>
      <p style={{ margin: "20px auto", maxWidth: 560 }}>
        {user ? (
          <>
            Prijavljeni ste kao <strong>{user.email}</strong>, ali taj račun nije administrator. Administrator Vam može dodijeliti pravo u
            administraciji (Korisnici), a voditelji repozitorija dodavanjem Vaše e-adrese u varijablu <code>ADMIN_EMAILS</code>.
          </>
        ) : (
          <>Za administraciju se prijavite administratorskim računom.</>
        )}
      </p>
      <Link href={user ? "/" : "/login?next=/admin"} className="start-quiz-btn">
        {user ? "Početna" : "Prijava"}
      </Link>
    </main>
  );
}
