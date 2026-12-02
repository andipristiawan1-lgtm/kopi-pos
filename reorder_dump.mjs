// language: Node.js, file: reorder_dump.mjs, target: Node 18+
// Susun ulang dump_remote.sql: urutkan CREATE TABLE sesuai dependensi FK,
// lalu semua INSERT sesuai urutan tabel yang sama. Dump mentah D1 menaruh
// order_items sebelum orders/users -> FK gagal saat eksekusi lokal.
import { readFileSync, writeFileSync } from "node:fs";

const raw = readFileSync("dump_remote.sql", "utf8");
const lines = raw.split("\n");

// FASE 1: klaim blok CREATE TABLE multi-baris dulu (tandai indeksnya)
const claimed = new Set();
const creates = new Map(); // table -> text
for (let i = 0; i < lines.length; i++) {
  const c = lines[i].match(/^CREATE TABLE (?:`(\w+)`|(\w+))/);
  if (!c) continue;
  const t = c[1] || c[2];
  let j = i;
  while (j < lines.length - 1 && !lines[j].trimEnd().endsWith(");")) j++;
  creates.set(t, lines.slice(i, j + 1).join("\n"));
  for (let k = i; k <= j; k++) claimed.add(k);
  i = j;
}

// FASE 2: sisanya — INSERT per tabel, lainnya apa adanya
const inserts = new Map();
const other = [];
for (let i = 0; i < lines.length; i++) {
  if (claimed.has(i)) continue;
  const m = lines[i].match(/^INSERT INTO "?(\w+)"?/);
  if (m) {
    if (!inserts.has(m[1])) inserts.set(m[1], []);
    inserts.get(m[1]).push(lines[i]);
  } else if (lines[i].trim()) {
    other.push(lines[i]);
  }
}

// FASE 3: keluarkan — CREATE+INSERT per tabel, urut dependensi FK
const order = [
  "users", "menu_items", "categories", "tables",
  "sessions", "settings", "inventory_items",
  "orders",            // FK: users
  "order_items",       // FK: orders, menu_items
  "purchases", "purchase_items", "payment_logs", "attendance_logs",
];
const seen = new Set();
const out = ["PRAGMA defer_foreign_keys=TRUE;"];
const emit = (t) => {
  if (!t || seen.has(t)) return;
  seen.add(t);
  if (creates.has(t)) out.push(creates.get(t));
  if (inserts.has(t)) out.push(inserts.get(t).join("\n"));
};
for (const t of order) emit(t);
for (const t of creates.keys()) emit(t); // sisa tabel tak terdaftar

writeFileSync("dump_ordered.sql", out.join("\n") + "\n");
console.log("OK -> dump_ordered.sql, tabel:", [...seen].join(", "));

