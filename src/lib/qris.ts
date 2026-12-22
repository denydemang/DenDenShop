import QRCode from "qrcode";

export interface TlvNode {
  tag: string;
  value: string;
}

export interface QrisInfo {
  valid: boolean;
  isDynamic: boolean;
  merchantName: string;
  merchantCity: string;
  currency: string;
  countryCode: string;
  amount: string | null;
  crcProvided: string;
  crcCalculated: string;
}

export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function normalizeQrisInput(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, "").trim();
}

export function parseEmvTlv(rawPayload: string): TlvNode[] {
  const payload = normalizeQrisInput(rawPayload);
  if (payload.length < 12) {
    throw new Error("String QRIS terlalu pendek atau kosong.");
  }

  const nodes: TlvNode[] = [];
  let cursor = 0;

  while (cursor < payload.length) {
    if (cursor + 4 > payload.length) {
      throw new Error(`Format TLV QRIS tidak valid di posisi ${cursor}.`);
    }
    const tag = payload.slice(cursor, cursor + 2);
    const lenText = payload.slice(cursor + 2, cursor + 4);
    if (!/^\d{2}$/.test(lenText)) {
      throw new Error(`Panjang nilai untuk tag "${tag}" tidak valid.`);
    }
    const length = Number.parseInt(lenText, 10);
    const valueStart = cursor + 4;
    const valueEnd = valueStart + length;
    if (valueEnd > payload.length) {
      throw new Error(`Nilai untuk tag "${tag}" terpotong.`);
    }
    const value = payload.slice(valueStart, valueEnd);
    nodes.push({ tag, value });
    cursor = valueEnd;
  }

  return nodes;
}

export function serializeEmvTlv(nodes: TlvNode[]): string {
  return nodes
    .map(({ tag, value }) => {
      if (tag.length !== 2) {
        throw new Error(`Tag EMVCo tidak valid: "${tag}".`);
      }
      if (value.length > 99) {
        throw new Error(`Nilai tag "${tag}" melebihi 99 karakter.`);
      }
      const len = String(value.length).padStart(2, "0");
      return `${tag}${len}${value}`;
    })
    .join("");
}

export function inspectQris(rawPayload: string): QrisInfo {
  const payload = normalizeQrisInput(rawPayload);
  const nodes = parseEmvTlv(payload);

  const lastNode = nodes[nodes.length - 1];
  if (!lastNode || lastNode.tag !== "63" || lastNode.value.length !== 4) {
    throw new Error("QRIS harus diakhiri tag CRC (6304XXXX).");
  }

  const payloadWithoutCrcValue = payload.slice(0, -4);
  const crcCalculated = crc16Ccitt(payloadWithoutCrcValue);
  const crcProvided = lastNode.value.toUpperCase();

  const findTag = (tag: string) => nodes.find((n) => n.tag === tag)?.value ?? "";

  if (findTag("00") !== "01") {
    throw new Error("Header payload QRIS (tag 00) harus bernilai 01.");
  }

  return {
    valid: crcProvided === crcCalculated,
    isDynamic: findTag("01") === "12",
    merchantName: findTag("59") || "-",
    merchantCity: findTag("60") || "-",
    currency: findTag("53") || "360",
    countryCode: findTag("58") || "ID",
    amount: findTag("54") || null,
    crcProvided,
    crcCalculated,
  };
}

export function generateDynamicQris(staticQris: string, amount: number): string {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Nominal QRIS harus berupa bilangan bulat lebih dari 0.");
  }
  if (amount > 999_999_999) {
    throw new Error("Nominal transaksi melebihi batas maksimum QRIS.");
  }

  const info = inspectQris(staticQris);
  if (!info.valid) {
    throw new Error(
      `Checksum CRC QRIS statis tidak valid (terbaca ${info.crcProvided}, seharusnya ${info.crcCalculated}).`
    );
  }

  const nodes = parseEmvTlv(staticQris).filter(
    (node) => node.tag !== "63" && node.tag !== "54"
  );

  // Set Point of Initiation Method (Tag 01) -> "12" (Dynamic QR)
  const tag01Idx = nodes.findIndex((n) => n.tag === "01");
  if (tag01Idx >= 0) {
    nodes[tag01Idx] = { tag: "01", value: "12" };
  } else {
    const tag00Idx = nodes.findIndex((n) => n.tag === "00");
    nodes.splice(tag00Idx + 1, 0, { tag: "01", value: "12" });
  }

  // Ensure currency code (Tag 53) is IDR ("360")
  const tag53Idx = nodes.findIndex((n) => n.tag === "53");
  const amountNode: TlvNode = { tag: "54", value: String(amount) };

  if (tag53Idx >= 0) {
    nodes[tag53Idx] = { tag: "53", value: "360" };
    nodes.splice(tag53Idx + 1, 0, amountNode);
  } else {
    const tag58Idx = nodes.findIndex((n) => n.tag === "58");
    const insertAt = tag58Idx >= 0 ? tag58Idx : nodes.length;
    nodes.splice(insertAt, 0, { tag: "53", value: "360" }, amountNode);
  }

  const body = serializeEmvTlv(nodes) + "6304";
  const crc = crc16Ccitt(body);
  return body + crc;
}

export async function renderQrisDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 512,
    color: {
      dark: "#111827",
      light: "#FFFFFF",
    },
  });
}
