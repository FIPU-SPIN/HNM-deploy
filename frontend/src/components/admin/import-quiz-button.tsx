"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { importQuizAction } from "@/server/admin-actions";

/** Imports a quiz previously exported as JSON from the editor. */
export function ImportQuizButton() {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          start(async () => {
            const res = await importQuizAction(await file.text());
            if (!res.ok) toast.error(res.error);
            else {
              toast.success("Kviz je uvezen kao neobjavljen.");
              router.push(`/admin/kvizovi/${res.id}`);
            }
          });
        }}
      />
      <Button variant="outline" disabled={pending} onClick={() => input.current?.click()}>
        <UploadIcon /> Uvezi JSON
      </Button>
    </>
  );
}
