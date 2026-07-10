// Cryptographically friendly short-code generator. Avoids ambiguous characters
// (0/O, 1/l/I) so users can read codes aloud or type them by hand.
const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateShortCode(length = 7): string {
  const buffer = new Uint8Array(length);
  crypto.getRandomValues(buffer);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[buffer[i] % ALPHABET.length];
  }
  return out;
}

const RESERVED_CODES = new Set([
  "api",
  "admin",
  "_next",
  "static",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "health",
  "links",
  "stats",
  "dashboard",
]);

export function isReservedCode(code: string): boolean {
  return RESERVED_CODES.has(code.toLowerCase());
}

export function normalizeCustomCode(input: string): string {
  return input.trim().replace(/[^a-zA-Z0-9-_]/g, "");
}
