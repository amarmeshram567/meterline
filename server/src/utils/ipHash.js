import { createHmac } from "node:crypto";

/**
 * Keyed hash of a client address. The raw IP is never stored. The key stays on the server,
 * so the hash cannot be reversed by hashing the address space.
 */
export function hashIp(ip, secret) {
  return createHmac("sha256", secret).update(String(ip ?? "unknown")).digest("hex");
}
