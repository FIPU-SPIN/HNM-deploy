"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircleIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createQuizAction } from "@/server/admin-actions";
import { PageSelect } from "./page-select";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending && <LoaderCircleIcon className="animate-spin" />} Stvori i uredi
    </Button>
  );
}

/** "Novi kviz": choose a title and the page the quiz belongs to, then continue in the editor. */
export function NewQuizDialog({ defaultPage = "" }: { defaultPage?: string }) {
  const [page, setPage] = useState(defaultPage);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon /> Novi kviz
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form action={createQuizAction} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Novi kviz</DialogTitle>
            <DialogDescription>Odaberite stranicu na kojoj će se kviz prikazivati. Kviz se pojavljuje na dnu te stranice kad ga objavite.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="new-quiz-title">Naslov</Label>
            <Input id="new-quiz-title" name="title" placeholder="npr. Naglasci u rečenici" required autoFocus />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="new-quiz-page">Stranica</Label>
            <PageSelect id="new-quiz-page" value={page} onChange={setPage} />
            <input type="hidden" name="lessonPath" value={page} />
          </div>
          <DialogFooter>
            <Submit />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
