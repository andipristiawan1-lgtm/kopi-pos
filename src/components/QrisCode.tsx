// language: TSX, file: src/components/QrisCode.tsx
// *render QRIS: gambar URL jika ada, selain itu gambar dari payload (+nominal opsional)*
import { QRCodeSVG } from "qrcode.react";
import { buildQrisWithAmount } from "../lib/qris";

export default function QrisCode({
  url,
  payload,
  amount,
  size = 160,
  className = "",
}: {
  url?: string | null;
  payload?: string | null;
  amount?: number | null;
  size?: number;
  className?: string;
}) {
  if (url) {
    return (
      <img
        src={url}
        alt="QRIS"
        style={{ width: size, height: size }}
        className={`object-contain ${className}`}
      />
    );
  }
  const value =
    amount && amount > 0 && payload
      ? buildQrisWithAmount(payload, amount)
      : payload || "";
  if (!value) return null;
  return <QRCodeSVG value={value} size={size} level="M" />;
}
