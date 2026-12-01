import { AdminPageTitle } from "@/components/admin/page-title";
import { UsersTable } from "@/components/admin/users-table";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/server/data";

export const metadata = { title: "Korisnici" };

export default async function UsersPage() {
  const me = await requireAdmin();
  const users = await (await backend()).listUsers();
  // With the Express backend an admin account may be linked to a user row by e-mail.
  const meId = users.find((u) => u.id === me.id || u.adminId === me.id)?.id ?? me.id;
  return (
    <>
      <AdminPageTitle title="Korisnici" description="Dodjela administratorskih prava i brisanje korisničkih računa." />
      <div className="p-6">
        <UsersTable meId={meId} users={users} />
      </div>
    </>
  );
}
