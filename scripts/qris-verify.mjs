// language: JS, file: scripts/qris-verify.mjs
// *verifikasi: CRC16 hasil hitungan vs checksum penerbit + contoh payload dinamis*
// jalankan: node scripts/qris-verify.mjs

const STATIC =
  "00020101021126690021ID.CO.BANKMANDIRI.WWW01189360000801638229580211716382295870303UMI51440014ID.CO.QRIS.WWW0215ID10243450964070303UMI5204274153033605802ID5914Poskuota store6015Ogan Komering U61053236262070703A0163043FCB";

function crc16(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// salinan buildQrisWithAmount dari src/lib/qris.ts
function buildQrisWithAmount(base, amount) {
  const s = base.trim().toUpperCase();
  if (!s.startsWith("0002") || !Number.isFinite(amount) || amount <= 0) return "";
  const tags = [];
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
  const out = [];
  let amountPlaced = false;
  for (const t of tags) {
    if (t.id === "63") continue;
    if (t.id === "54") { out.push({ id: "54", value: amountStr }); amountPlaced = true; continue; }
    if (t.id === "01" && t.value === "11") { out.push({ id: "01", value: "12" }); continue; }
    out.push(t);
    if (t.id === "53") { out.push({ id: "54", value: amountStr }); amountPlaced = true; }
  }
  if (!amountPlaced) {
    const idx = out.findIndex((t) => t.id === "58");
    const tlv = { id: "54", value: amountStr };
    if (idx >= 0) out.splice(idx, 0, tlv); else out.push(tlv);
  }
  const body =
    out.map((t) => t.id + t.value.length.toString().padStart(2, "0") + t.value).join("") + "6304";
  return body + crc16(body);
}

console.log("=== VERIFIKASI QRIS ===");
console.log("payload statis:", STATIC);
console.log("");

const issuerCrc = STATIC.slice(-4);
const computedCrc = crc16(STATIC.slice(0, -4));
console.log("[1] CRC penerbit      :", issuerCrc);
console.log("[1] CRC hasil hitungan:", computedCrc);
console.log(
  issuerCrc === computedCrc
    ? "PASS — implementasi identik dengan penerbit (QRIS Mandiri)"
    : "FAIL — algoritma tidak cocok, QR dinamis akan ditolak",
);
console.log("");

const SAMPLE = 25000;
const dyn = buildQrisWithAmount(STATIC, SAMPLE);
console.log(`[2] contoh dinamis Rp ${SAMPLE.toLocaleString("id-ID")}:`);
console.log(dyn);
console.log("");

const dynValid = crc16(dyn.slice(0, -4)) === dyn.slice(-4);
console.log("[3] CRC dinamis valid :", dynValid);
console.log("[3] tag 54 nominal    :", dyn.includes(`5405${SAMPLE}`) ? `PASS (5405${SAMPLE})` : "NG");
console.log("[3] tag 01 dinamis    :", dyn.includes("010212") ? "PASS (010212)" : "NG");
