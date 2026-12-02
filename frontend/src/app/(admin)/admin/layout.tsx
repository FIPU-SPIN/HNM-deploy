import Link from "next/link";
import { LogOutIcon } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "@/server/auth-actions";

export const metadata = { title: { default: "Administracija", template: "%s · Administracija HNM" } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col bg-muted/40 md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 bg-brand-deep p-4 text-white md:sticky md:top-0 md:h-dvh md:w-60">
        <Link href="/admin" className="font-heading text-lg leading-tight font-semibold">
          HNM <span className="text-sun">administracija</span>
        </Link>
        <AdminNav />
        <div className="mt-auto hidden border-t border-white/10 pt-4 md:block">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-white/60">{user.email}</p>
          <form action={logoutAction} className="mt-2">
            <Button type="submit" variant="ghost" size="sm" className="-ml-2 text-white/70 hover:bg-white/10 hover:text-white">
              <LogOutIcon /> Odjava
            </Button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
