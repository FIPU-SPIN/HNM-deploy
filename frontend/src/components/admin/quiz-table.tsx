"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ArrowDownIcon, ArrowUpIcon, CopyIcon, EyeIcon, LockIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deleteQuizAction, duplicateQuizAction, moveQuizAction, togglePublishedAction } from "@/server/admin-actions";

export type QuizRow = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  requiresLogin: boolean;
  lesson: string | null;
  steps: number;
  scored: number;
  attempts: number;
  avg: number | null;
  updatedAt: number;
};

export function QuizTable({ rows }: { rows: QuizRow[] }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>, msg?: string) =>
    start(async () => {
      await fn();
      if (msg) toast.success(msg);
    });

  if (!rows.length) {
    return <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">Još nema kvizova. Kliknite „Novi kviz”.</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs" aria-busy={pending}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Redoslijed</TableHead>
            <TableHead>Kviz</TableHead>
            <TableHead className="hidden lg:table-cell">Stranica</TableHead>
            <TableHead className="hidden sm:table-cell">Pitanja</TableHead>
            <TableHead className="hidden md:table-cell">Rješavanja</TableHead>
            <TableHead>Objavljen</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={r.id}>
              <TableCell>
                <div className="flex">
                  <Button variant="ghost" size="icon-xs" disabled={i === 0 || pending} onClick={() => run(() => moveQuizAction(r.id, -1))} aria-label="Pomakni gore">
                    <ArrowUpIcon />
                  </Button>
                  <Button variant="ghost" size="icon-xs" disabled={i === rows.length - 1 || pending} onClick={() => run(() => moveQuizAction(r.id, 1))} aria-label="Pomakni dolje">
                    <ArrowDownIcon />
                  </Button>
                </div>
              </TableCell>
              <TableCell>
                <Link href={`/admin/kvizovi/${r.id}`} className="font-medium text-brand-deep hover:underline">
                  {r.title}
                </Link>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  /kviz/{r.slug}
                  {r.requiresLogin && <LockIcon className="size-3" aria-label="Zahtijeva prijavu" />}
                </div>
              </TableCell>
              <TableCell className="hidden lg:table-cell">{r.lesson ? <Badge variant="secondary">{r.lesson}</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
              <TableCell className="hidden tabular-nums sm:table-cell">
                {r.steps} <span className="text-muted-foreground">({r.scored} bod.)</span>
              </TableCell>
              <TableCell className="hidden tabular-nums md:table-cell">
                {r.attempts}
                {r.avg !== null && <span className="text-muted-foreground"> · Ø {Math.round(r.avg)} %</span>}
              </TableCell>
              <TableCell>
                <Switch
                  checked={r.published}
                  disabled={pending}
                  onCheckedChange={(v) => run(() => togglePublishedAction(r.id, v), v ? "Kviz je objavljen." : "Kviz je skriven.")}
                  aria-label="Objavljen"
                />
              </TableCell>
              <TableCell>
                <AlertDialog>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Akcije">
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/kvizovi/${r.id}`}>
                          <PencilIcon /> Uredi
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/kviz/${r.slug}`} target="_blank">
                          <EyeIcon /> Otvori na stranici
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => run(() => duplicateQuizAction(r.id), "Kopija je stvorena.")}>
                        <CopyIcon /> Dupliciraj
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem variant="destructive">
                          <Trash2Icon /> Obriši
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Obrisati kviz „{r.title}”?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Trajno se brišu kviz i svih {r.attempts} spremljenih rješavanja. Ova se radnja ne može poništiti.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Odustani</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => run(() => deleteQuizAction(r.id), "Kviz je obrisan.")}>
                        Obriši
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
