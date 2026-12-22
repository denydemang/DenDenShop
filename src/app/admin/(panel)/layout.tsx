import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, settings] = await Promise.all([
    getAdminSession(),
    getPublicStoreSettings(),
  ]);

  if (!session) {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      adminName={session.name}
      adminEmail={session.email}
      storeName={settings.storeName}
    >
      {children}
    </AdminShell>
  );
}
