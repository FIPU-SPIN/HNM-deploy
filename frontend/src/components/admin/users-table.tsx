"use client";

import { useTransition } from "react";
import { Trash2Icon } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deleteUserAction, setUserRoleAction } from "@/server/admin-actions";

type U = { id: string; name: string; email: string; role: "user" | "admin"; createdAt: number; attempts: number };
const fmt = new Intl.DateTimeFormat("hr-HR", { dateStyle: "medium" });

export function UsersTable({ users, meId }: { users: U[]; meId: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ime</TableHead>
            <TableHead>E-adresa</TableHead>
            <TableHead className="hidden md:table-cell">Registriran</TableHead>
            <TableHead className="hidden sm:table-cell">Rješavanja</TableHead>
            <TableHead>Uloga</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-medium">
                {u.name} {u.id === meId && <Badge variant="secondary">vi</Badge>}
              </TableCell>
              <TableCell className="text-muted-foreground">{u.email}</TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">{fmt.format(u.createdAt)}</TableCell>
              <TableCell className="hidden tabular-nums sm:table-cell">{u.attempts}</TableCell>
              <TableCell>
                <Select
                  value={u.role}
                  disabled={pending || u.id === meId}
                  onValueChange={(role) =>
                    start(async () => {
                      const r = await setUserRoleAction(u.id, role as U["role"]);
                      if (r.error) toast.error(r.error);
                      else toast.success("Uloga je promijenjena.");
                    })
                  }
                >
                  <SelectTrigger size="sm" className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Korisnik</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                {u.id !== meId && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Obriši korisnika">
                        <Trash2Icon />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Obrisati račun {u.email}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Račun se trajno briše. Njegovih {u.attempts} rješavanja ostaje u statistici kao anonimna. Ova se radnja ne može poništiti.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Odustani</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() =>
                            start(async () => {
                              const r = await deleteUserAction(u.id);
                              if (r.error) toast.error(r.error);
                              else toast.success("Korisnik je obrisan.");
                            })
                          }
                        >
                          Obriši
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
