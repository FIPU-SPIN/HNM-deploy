import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { backend } from "@/server/data";
import { cn } from "@/lib/utils";

export const metadata = { title: "Rezultati" };

const fmt = new Intl.DateTimeFormat("hr-HR", { dateStyle: "short", timeStyle: "short" });

export default async function ResultsPage({ searchParams }: PageProps<"/admin/rezultati">) {
  const { kviz } = await searchParams;
  const quizId = typeof kviz === "string" ? kviz : "";
  const be = await backend();
  const [quizzes, rows] = await Promise.all([be.listQuizzes(), be.listAttempts(quizId || undefined)]);
  const scored = rows.filter((r) => r.max > 0);
  const avg = scored.length ? Math.round(scored.reduce((s, r) => s + (100 * r.score) / r.max, 0) / scored.length) : null;

  return (
    <>
      <AdminPageTitle title="Rezultati" description={`${rows.length} rješavanja${avg !== null ? ` · prosječna uspješnost ${avg} %` : ""}`} />
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/rezultati">
            <Badge variant={!quizId ? "default" : "outline"} className="h-7 px-3">
              Svi kvizovi
            </Badge>
          </Link>
          {quizzes.map((q) => (
            <Link key={q.id} href={`/admin/rezultati?kviz=${q.id}`}>
              <Badge variant={quizId === q.id ? "default" : "outline"} className="h-7 px-3">
                {q.title}
              </Badge>
            </Link>
          ))}
        </div>
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          {rows.length === 0 ? (
            <p className="p-10 text-center text-muted-foreground">Nema rješavanja.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vrijeme</TableHead>
                  <TableHead>Kviz</TableHead>
                  <TableHead>Korisnik</TableHead>
                  <TableHead className="text-right">Rezultat</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const pct = r.max ? Math.round((100 * r.score) / r.max) : null;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-muted-foreground tabular-nums">{fmt.format(r.at)}</TableCell>
                      <TableCell className="font-medium">{r.quiz}</TableCell>
                      <TableCell>
                        {r.user ?? <span className="text-muted-foreground">anonimno</span>}
                        {r.email && <span className="block text-xs text-muted-foreground">{r.email}</span>}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {pct === null ? (
                          <span className="text-muted-foreground">samoprocjena</span>
                        ) : (
                          <span className={cn("font-medium", pct >= 70 ? "text-success" : pct < 50 && "text-destructive")}>
                            {r.score}/{r.max} · {pct} %
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </>
  );
}
