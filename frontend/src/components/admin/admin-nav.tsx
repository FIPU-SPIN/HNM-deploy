"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3Icon, ExternalLinkIcon, LayoutDashboardIcon, ListChecksIcon, UsersIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Pregled", icon: LayoutDashboardIcon, exact: true },
  { href: "/admin/kvizovi", label: "Kvizovi", icon: ListChecksIcon },
  { href: "/admin/rezultati", label: "Rezultati", icon: BarChart3Icon },
  { href: "/admin/korisnici", label: "Korisnici", icon: UsersIcon },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {ITEMS.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white",
              active && "bg-white/15 text-white",
            )}
          >
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
      <Link href="/" className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/10 hover:text-white md:mt-4">
        <ExternalLinkIcon className="size-4" /> Na stranicu
      </Link>
    </nav>
  );
}
