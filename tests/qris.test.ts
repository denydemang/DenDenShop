import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  crc16Ccitt,
  generateDynamicQris,
  inspectQris,
  parseEmvTlv,
  serializeEmvTlv,
} from "../src/lib/qris";

function buildSignedQris(nodes: { tag: string; value: string }[]): string {
  const body = serializeEmvTlv(nodes) + "6304";
  return body + crc16Ccitt(body);
}

const SAMPLE_STATIC_QRIS = buildSignedQris([
  { tag: "00", value: "01" },
  { tag: "01", value: "11" },
  { tag: "26", value: "0011ID.DANA.WWW011893600915300000000102091234567890303UMI" },
  { tag: "52", value: "5999" },
  { tag: "53", value: "360" },
  { tag: "58", value: "ID" },
  { tag: "59", value: "TOKO 010211 DEMO" },
  { tag: "60", value: "JAKARTA" },
  { tag: "61", value: "12345" },
]);

describe("QRIS EMVCo dynamic converter", () => {
  it("computes standard CRC16-CCITT check value for 123456789", () => {
    assert.equal(crc16Ccitt("123456789"), "29B1");
  });

  it("inspects valid static QRIS correctly", () => {
    const info = inspectQris(SAMPLE_STATIC_QRIS);
    assert.equal(info.valid, true);
    assert.equal(info.isDynamic, false);
    assert.equal(info.merchantName, "TOKO 010211 DEMO");
    assert.equal(info.merchantCity, "JAKARTA");
    assert.equal(info.amount, null);
  });

  it("converts static QRIS to dynamic without corrupting merchant name containing 010211", () => {
    const dynamic = generateDynamicQris(SAMPLE_STATIC_QRIS, 25000);
    const info = inspectQris(dynamic);
    assert.equal(info.valid, true);
    assert.equal(info.isDynamic, true);
    assert.equal(info.amount, "25000");
    assert.equal(info.merchantName, "TOKO 010211 DEMO");
    assert.equal(info.currency, "360");

    const nodes = parseEmvTlv(dynamic);
    const tag54Index = nodes.findIndex((n) => n.tag === "54");
    const tag53Index = nodes.findIndex((n) => n.tag === "53");
    assert.equal(tag54Index, tag53Index + 1);
  });

  it("replaces pre-existing amount when regenerating dynamic QRIS", () => {
    const first = generateDynamicQris(SAMPLE_STATIC_QRIS, 15000);
    const second = generateDynamicQris(first, 1500000);
    const info = inspectQris(second);
    assert.equal(info.valid, true);
    assert.equal(info.amount, "1500000");

    const tag54Count = parseEmvTlv(second).filter((n) => n.tag === "54").length;
    assert.equal(tag54Count, 1);
  });

  it("rejects corrupted CRC checksum", () => {
    const tampered = SAMPLE_STATIC_QRIS.slice(0, -1) + (SAMPLE_STATIC_QRIS.endsWith("0") ? "1" : "0");
    assert.throws(() => generateDynamicQris(tampered, 10000), /CRC/);
  });

  it("rejects non-positive or non-integer amounts", () => {
    assert.throws(() => generateDynamicQris(SAMPLE_STATIC_QRIS, 0));
    assert.throws(() => generateDynamicQris(SAMPLE_STATIC_QRIS, -5000));
    assert.throws(() => generateDynamicQris(SAMPLE_STATIC_QRIS, 12.5));
  });
});
