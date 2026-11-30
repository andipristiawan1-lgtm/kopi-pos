// language: TS, file: src/lib/qris.ts
// *injeksi nominal (tag 54) ke payload QRIS statis + hitung ulang CRC16-CCITT*

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

type Tlv = { id: string; value: string };

// Ubah payload statis jadi dinamis: nominal tertanam, tag 01 = 12, CRC baru
export function buildQrisWithAmount(base: string, amount: number): string {
  const s = base.trim().toUpperCase();
  if (!s.startsWith("0002") || !Number.isFinite(amount) || amount <= 0) return "";

  // Parse TLV level atas (id 2 digit, len 2 digit, value)
  const tags: Tlv[] = [];
  let pos = 0;
  while (pos + 4 <= s.length) {
    const id = s.substr(pos, 2);
    const len = parseInt(s.substr(pos + 2, 2), 10);
    if (!Number.isInteger(len) || len < 0 || pos + 4 + len > s.length) break;
    tags.push({ id, value: s.substr(pos + 4, len) });
    pos += 4 + len;
  }
  if (!tags.length) return "";

  const amountStr = String(Math.round(amount));
  const out: Tlv[] = [];
  let amountPlaced = false;

  for (const t of tags) {
    if (t.id === "63") continue; // CRC dihitung ulang di akhir
    if (t.id === "54") {
      out.push({ id: "54", value: amountStr }); // replace jika sudah ada
      amountPlaced = true;
      continue;
    }
    if (t.id === "01" && t.value === "11") {
      out.push({ id: "01", value: "12" }); // 11=statis → 12=dinamis
      continue;
    }
    out.push(t);
    if (t.id === "53") {
      // tag 54 berdiri tepat setelah tag mata uang (53) per spesifikasi EMV
      out.push({ id: "54", value: amountStr });
      amountPlaced = true;
    }
  }
  if (!amountPlaced) {
    const idx = out.findIndex((t) => t.id === "58");
    const tlv: Tlv = { id: "54", value: amountStr };
    if (idx >= 0) out.splice(idx, 0, tlv);
    else out.push(tlv);
  }

  const body =
    out.map((t) => t.id + t.value.length.toString().padStart(2, "0") + t.value).join("") +
    "6304";
  return body + crc16(body);
}
