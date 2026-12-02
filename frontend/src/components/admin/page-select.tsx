"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NO_PAGE, QUIZ_PAGES } from "@/lib/nav";

/** Picks the public page whose "Provjeri svoje znanje" box shows the quiz. */
export function PageSelect({ value, onChange, name, id }: { value: string; onChange?: (v: string) => void; name?: string; id?: string }) {
  return (
    <Select name={name} value={value || NO_PAGE} onValueChange={(v) => onChange?.(v === NO_PAGE ? "" : v)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_PAGE}>— Nijedna (samo na popisu /kvizovi)</SelectItem>
        <SelectGroup>
          <SelectLabel>Stranice</SelectLabel>
          {QUIZ_PAGES.map((p) => (
            <SelectItem key={p.href} value={p.href}>
              {p.title}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
