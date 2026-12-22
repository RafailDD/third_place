/**
 * ISO 3166-1 alpha-2 country code -> flag emoji (regional indicator symbols).
 * Pure and dependency-free so it is safe for client bundles.
 */
export function countryCodeToFlag(cc: string): string {
  if (!/^[A-Za-z]{2}$/.test(cc)) return "";
  const code = cc.toUpperCase().charCodeAt(0) - 65;
  const code2 = cc.toUpperCase().charCodeAt(1) - 65;
  if (code < 0 || code > 25 || code2 < 0 || code2 > 25) return "";
  return String.fromCodePoint(0x1f1e6 + code, 0x1f1e6 + code2);
}
