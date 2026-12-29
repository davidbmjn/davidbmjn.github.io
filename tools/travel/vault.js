// Everything private is encrypted in the browser. The password never leaves it.
const enc = new TextEncoder(), dec = new TextDecoder(), ROUNDS = 600000;
export const b64 = b => { b = new Uint8Array(b); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
export const id = () => [...rnd(9)].map(x => x.toString(16).padStart(2, "0")).join("");
const aes = (k, use = ["encrypt", "decrypt"]) => crypto.subtle.importKey("raw", k, "AES-GCM", true, use);
async function fromPassword(password, salt, rounds) {
  const k = await crypto.subtle.importKey("raw", enc.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function seal(key, bytes) {           // 12 bytes of nonce, then the ciphertext
  const iv = rnd(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes)), o = new Uint8Array(12 + c.length);
  o.set(iv); o.set(c, 12); return o;
}
export const open = (key, b) => (b = new Uint8Array(b), crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)));
/** A random key encrypts the content; the password only encrypts that key. */
export async function create(password) {
  const k = rnd(32), salt = rnd(16);
  return { key: await aes(k), lock: { v: 1, rounds: ROUNDS, salt: b64(salt), key: b64(await seal(await fromPassword(password, salt, ROUNDS), k)) } };
}
export async function unlock(password, file) {     // throws if the password is wrong
  return aes(await open(await fromPassword(password, raw(file.lock.salt), file.lock.rounds), raw(file.lock.key)));
}
export const write = async (key, lock, data) => JSON.stringify({ lock, data: b64(await seal(key, enc.encode(JSON.stringify(data)))) });
export const read = async (key, file) => JSON.parse(dec.decode(await open(key, raw(file.data))));
export const keep = async key => b64(await crypto.subtle.exportKey("raw", key));
export const restore = s => aes(raw(s));
