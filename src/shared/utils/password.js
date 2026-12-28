// Demo-grade hashing: keeps plain-text passwords out of IndexedDB.
// A real product needs server-side auth with a slow, per-user salted hash.
export async function hashPassword(password, email) {
  const data = new TextEncoder().encode(`zestrun:${email.toLowerCase().trim()}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
