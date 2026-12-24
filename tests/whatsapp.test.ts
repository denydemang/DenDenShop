import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildGameRequestMessage,
  buildGeneralAdminMessage,
  buildOrderWhatsappMessage,
  buildProductInquiryMessage,
  buildProductInquiryUrl,
  buildWhatsappUrl,
  formatWhatsappDisplay,
  normalizeWhatsappNumber,
} from "../src/lib/whatsapp";

describe("WhatsApp helper", () => {
  it("normalizes Indonesian phone numbers to 62 format", () => {
    assert.equal(normalizeWhatsappNumber("0812-3456-7890"), "6281234567890");
    assert.equal(normalizeWhatsappNumber("+62 812 3456 7890"), "6281234567890");
    assert.equal(normalizeWhatsappNumber("6281234567890"), "6281234567890");
    assert.equal(normalizeWhatsappNumber("81234567890"), "6281234567890");
  });

  it("formats WhatsApp number cleanly for display", () => {
    assert.equal(formatWhatsappDisplay("081234567890"), "+62 812-3456-7890");
    assert.equal(formatWhatsappDisplay(""), "-");
  });

  it("builds wa.me URL with invoice, items, and exact amount", () => {
    const message = buildOrderWhatsappMessage({
      storeName: "DenDenShop",
      adminWhatsapp: "081234567890",
      invoiceCode: "DDS-20261222-AB12C",
      customerName: "Budi",
      customerPhone: "6289876543210",
      customerEmail: "budi@contoh.com",
      items: [
        { productTitle: "Template Notion", qty: 2, lineTotal: 78000 },
        { productTitle: "Voucher Canva", qty: 1, lineTotal: 15000 },
      ],
      totalAmount: 93000,
      confirmedAt: new Date("2026-12-22T11:30:00Z"),
    });

    assert.match(message, /DDS-20261222-AB12C/);
    assert.match(message, /Email: budi@contoh\.com/);
    assert.match(message, /Template Notion x2/);
    assert.match(message, /Voucher Canva x1/);
    assert.match(message, /93\.000/);

    const legacyMessage = buildOrderWhatsappMessage({
      storeName: "DenDenShop",
      adminWhatsapp: "081234567890",
      template: "Invoice: {invoiceCode}\nNo. WA: {customerPhone}\nTotal: {totalAmount}",
      invoiceCode: "DDS-20261222-AB12C",
      customerName: "Budi",
      customerPhone: "6289876543210",
      customerEmail: "budi@contoh.com",
      items: [{ productTitle: "Template Notion", qty: 1, lineTotal: 39000 }],
      totalAmount: 39000,
      confirmedAt: new Date("2026-12-22T11:30:00Z"),
    });
    assert.match(legacyMessage, /No\. WA: 6289876543210\nEmail: budi@contoh\.com/);

    const customNoPhoneLine = buildOrderWhatsappMessage({
      storeName: "DenDenShop",
      adminWhatsapp: "081234567890",
      template: "Pesanan {invoiceCode} - {totalAmount}",
      invoiceCode: "DDS-20261222-AB12C",
      customerName: "Budi",
      customerPhone: "6289876543210",
      customerEmail: "budi@contoh.com",
      items: [{ productTitle: "Template Notion", qty: 1, lineTotal: 39000 }],
      totalAmount: 39000,
      confirmedAt: new Date("2026-12-22T11:30:00Z"),
    });
    assert.match(customNoPhoneLine, /\n\nEmail: budi@contoh\.com/);

    const url = buildWhatsappUrl("0812-3456-7890", message);
    assert.ok(url.startsWith("https://wa.me/6281234567890?text="));
    assert.ok(url.includes("DDS-20261222-AB12C"));
  });

  it("builds product inquiry message and wa.me URL with topic and custom note", () => {
    const message = buildProductInquiryMessage({
      storeName: "DenDenShop",
      adminWhatsapp: "081234567890",
      productTitle: "Voucher Canva Pro 1 Bulan",
      price: 15000,
      stock: 0,
      topic: "Ketersediaan stok",
      customQuestion: "Kapan restock berikutnya?",
      productUrl: "https://dendenshop.local/produk/voucher-canva-pro-1-bulan",
    });

    assert.match(message, /Voucher Canva Pro 1 Bulan/);
    assert.match(message, /15\.000/);
    assert.match(message, /Stok habis/);
    assert.match(message, /Ketersediaan stok/);
    assert.match(message, /Kapan restock berikutnya\?/);

    const url = buildProductInquiryUrl({
      storeName: "DenDenShop",
      adminWhatsapp: "081234567890",
      productTitle: "Voucher Canva Pro 1 Bulan",
      price: 15000,
    });
    assert.ok(url.startsWith("https://wa.me/6281234567890?text="));
    assert.match(buildGeneralAdminMessage("DenDenShop", "Konfirmasi bayar"), /Konfirmasi bayar/);
  });

  it("builds custom game request message with 3-day estimate and optional title", () => {
    const generic = buildGameRequestMessage("DenDenShop");
    assert.match(generic, /request game/i);
    assert.match(generic, /3 hari/i);
    assert.match(generic, /Nama game:/);

    const named = buildGameRequestMessage("DenDenShop", "  Red Dead Redemption  ");
    assert.match(named, /\*Red Dead Redemption\*/);
    assert.match(named, /3 hari/i);
  });
});
