import type { Metadata } from "next";
import Link from "next/link";
import "./legacy.css";

export const metadata: Metadata = { title: "Stranica nije pronađena" };

export default function GlobalNotFound() {
  return (
    <html lang="hr">
      <body>
        <main className="bodydruga" style={{ textAlign: "center", padding: "80px 20px" }}>
          <h1 className="glavni-naslov">Stranica nije pronađena</h1>
          <p style={{ margin: "20px 0" }}>Tražena stranica ne postoji.</p>
          <Link href="/" className="start-quiz-btn">
            Početna
          </Link>
        </main>
      </body>
    </html>
  );
}
