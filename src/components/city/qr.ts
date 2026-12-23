import qrcode from "./vendor/qrcode.js";

export function qrSvg(value: string): string {
  const qr = qrcode(0, "M");
  qr.addData(value, "Byte");
  qr.make();
  return qr.createSvgTag({ cellSize: 2, margin: 4, scalable: true });
}
