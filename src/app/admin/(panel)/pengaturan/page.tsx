import { SettingsManager } from "@/components/admin/SettingsManager";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getStoreSettings();

  return (
    <SettingsManager
      initialSettings={{
        storeName: settings.storeName,
        tagline: settings.tagline,
        adminWhatsapp: settings.adminWhatsapp,
        qrisStaticString: settings.qrisStaticString,
        orderExpiryMinutes: settings.orderExpiryMinutes,
        waMessageTemplate: settings.waMessageTemplate,
        announcementText: settings.announcementText,
      }}
    />
  );
}
