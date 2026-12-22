import { CartDrawer } from "@/components/store/CartDrawer";
import { CartProvider } from "@/components/store/CartProvider";
import { FloatingAdminContact } from "@/components/store/FloatingAdminContact";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getPublicStoreSettings();

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <StoreHeader
          storeName={settings.storeName}
          announcementText={settings.announcementText}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <StoreFooter
          storeName={settings.storeName}
          tagline={settings.tagline}
          adminWhatsapp={settings.adminWhatsapp}
          year={new Date().getFullYear()}
        />
        <FloatingAdminContact
          storeName={settings.storeName}
          adminWhatsapp={settings.adminWhatsapp}
        />
        <CartDrawer />
      </div>
    </CartProvider>
  );
}
