import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { backend } from "@/server/data";
import { NewQuizDialog } from "@/components/admin/new-quiz-dialog";

const fmt = new Intl.DateTimeFormat("hr-HR", { dateStyle: "short", timeStyle: "short" });

export default async function AdminHome() {
  const be = await backend();
  const [st, recent] = await Promise.all([be.stats(), be.listAttempts(undefined, 8)]);
  const stats = [
    { label: "Kvizovi", value: st.quizzes, hint: `${st.published} objavljeno`, href: "/admin/kvizovi" },
    { label: "Rješavanja", value: st.attempts, hint: "ukupno spremljenih", href: "/admin/rezultati" },
    { label: "Korisnici", value: st.users, hint: "registriranih računa", href: "/admin/korisnici" },
  ];
  return (
    <>
      <AdminPageTitle
        title="Pregled"
        description="Upravljanje kvizovima, korisnicima i rezultatima."
        actions={
            <NewQuizDialog />
        }
      />
      <div className="space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <Link key={s.label} href={s.href}>
              <Card className="transition hover:shadow-md">
                <CardHeader>
                  <CardDescription>{s.label}</CardDescription>
                  <CardTitle className="font-heading text-4xl text-brand-deep tabular-nums">{s.value}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{s.hint}</CardContent>
              </Card>
            </Link>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Nedavna rješavanja</CardTitle>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">Još nema rješavanja.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kviz</TableHead>
                    <TableHead>Korisnik</TableHead>
                    <TableHead>Vrijeme</TableHead>
                    <TableHead className="text-right">Rezultat</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.quiz}</TableCell>
                      <TableCell>{r.user ?? <span className="text-muted-foreground">anonimno</span>}</TableCell>
                      <TableCell className="text-muted-foreground">{fmt.format(r.at)}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.max ? `${r.score}/${r.max}` : "–"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
