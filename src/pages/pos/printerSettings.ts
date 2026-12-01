// ============================================================
// PRINT SETTINGS — preferensi cetak per perangkat (localStorage)
// mode: "cleanter" (bluetooth via HP) | "browser" (window.print)
// paper: 58 | 80 (mm)
// ============================================================
export type PrintMode = "cleanter" | "browser";
export type PrintPaper = "58" | "80";

const KEY_MODE = "printer_mode";
const KEY_PAPER = "printer_paper";

export function getPrintMode(): PrintMode {
  const v = localStorage.getItem(KEY_MODE);
  return v === "browser" ? "browser" : "cleanter"; // default: cleanter
}

export function getPrintPaper(): PrintPaper {
  const v = localStorage.getItem(KEY_PAPER);
  return v === "58" ? "58" : "80"; // default: 80mm
}

export function savePrintSettings(mode: PrintMode, paper: PrintPaper) {
  localStorage.setItem(KEY_MODE, mode);
  localStorage.setItem(KEY_PAPER, paper);
}
