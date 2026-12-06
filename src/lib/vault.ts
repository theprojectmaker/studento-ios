/**
 * End-to-end encrypted account backup ("vault") and encrypted share codes.
 *
 * Account backup: a random 32-byte data key lives only on this phone (SecureStore / Keychain).
 * Schedule data is sealed with it (tweetnacl secretbox) before it leaves the phone. So a new phone
 * can restore, the data key is also stored wrapped with a key stretched from the account password
 * (salted, iterated SHA-512). The server only ever holds { v: 2, box, wrap } — ciphertext.
 *
 * Share codes: the schedule is sealed with a key made from the secret half of the code. The server
 * stores the box under the public half (6 chars); the secret half never leaves the two phones.
 */
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import nacl from 'tweetnacl';

import { b64, unb64 } from './beam-crypto';

nacl.setPRNG((x, n) => {
  const b = Crypto.getRandomBytes(n);
  for (let i = 0; i < n; i++) x[i] = b[i];
});

const KEY_NAME = 'studento.vault.key.v1';
const WRAP_NAME = 'studento.vault.wrap.v1';
const ROUNDS = 20000;

function utf8(s: string): Uint8Array {
  const bin = unescape(encodeURIComponent(s));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function unutf8(u: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return decodeURIComponent(escape(bin));
}
function cat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const o = new Uint8Array(a.length + b.length);
  o.set(a);
  o.set(b, a.length);
  return o;
}

/** Password -> 32-byte key. Iterated so guessing passwords against a stolen blob is slow. */
function stretch(password: string, salt: Uint8Array): Uint8Array {
  const pw = utf8(password);
  let h = nacl.hash(cat(salt, pw));
  for (let i = 1; i < ROUNDS; i++) h = nacl.hash(cat(h, pw));
  return h.subarray(0, 32);
}

function seal(text: string, key: Uint8Array): string {
  const nonce = nacl.randomBytes(24);
  return `${b64(nonce)}.${b64(nacl.secretbox(utf8(text), nonce, key))}`;
}
function open(boxed: string, key: Uint8Array): string | null {
  const [n, c] = boxed.split('.');
  if (!n || !c) return null;
  const out = nacl.secretbox.open(unb64(c), unb64(n), key);
  return out ? unutf8(out) : null;
}

/* ---------------- the data key on this phone ---------------- */
async function getItem(name: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return globalThis.localStorage?.getItem(name) ?? null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(name).catch(() => null);
}
async function setItem(name: string, v: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (v) globalThis.localStorage?.setItem(name, v);
      else globalThis.localStorage?.removeItem(name);
    } catch {}
    return;
  }
  if (v) await SecureStore.setItemAsync(name, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
  else await SecureStore.deleteItemAsync(name).catch(() => {});
}
async function readKey(): Promise<Uint8Array | null> {
  const s = await getItem(KEY_NAME);
  const k = s ? unb64(s) : null;
  return k && k.length === 32 ? k : null;
}
const writeKey = (k: Uint8Array | null) => setItem(KEY_NAME, k ? b64(k) : null);
/** The wrapped key is not secret (the server has it too); kept here so pushes work after a restart. */
async function readWrap(): Promise<VaultBlob['wrap'] | null> {
  if (wrapCache) return wrapCache;
  try {
    const s = await getItem(WRAP_NAME);
    wrapCache = s ? (JSON.parse(s) as VaultBlob['wrap']) : null;
  } catch {}
  return wrapCache;
}
async function saveWrap(w: VaultBlob['wrap'] | null) {
  wrapCache = w;
  await setItem(WRAP_NAME, w ? JSON.stringify(w) : null);
}

export const hasVaultKey = async () => !!(await readKey()) && !!(await readWrap());
export async function forgetVaultKey() {
  await writeKey(null);
  await saveWrap(null);
}

/** What the server stores in place of the old plaintext blob. */
export interface VaultBlob {
  v: 2;
  box: string;
  wrap: { salt: string; box: string };
}
export const isVaultBlob = (d: unknown): d is VaultBlob => !!d && typeof d === 'object' && (d as { v?: unknown }).v === 2 && typeof (d as { box?: unknown }).box === 'string';

let wrapCache: VaultBlob['wrap'] | null = null;

/**
 * Called at sign-in/sign-up with the password (the only moment we have it).
 * Unwraps the key from an existing blob, or makes a new key. Returns false on a bad unwrap.
 */
export async function unlockVault(password: string, existing: unknown): Promise<boolean> {
  if (isVaultBlob(existing)) {
    const kek = stretch(password, unb64(existing.wrap.salt));
    const k = open(existing.wrap.box, kek);
    if (!k) return false;
    await writeKey(unb64(k));
    await saveWrap(existing.wrap);
    return true;
  }
  const key = (await readKey()) ?? nacl.randomBytes(32);
  const salt = nacl.randomBytes(16);
  await writeKey(key);
  await saveWrap({ salt: b64(salt), box: seal(b64(key), stretch(password, salt)) });
  return true;
}

/** Re-wrap the key after a password change so restore keeps working. */
export async function rewrapVault(newPassword: string): Promise<void> {
  const key = await readKey();
  if (!key) return;
  const salt = nacl.randomBytes(16);
  await saveWrap({ salt: b64(salt), box: seal(b64(key), stretch(newPassword, salt)) });
}

/** Seal data for the server. Null when this phone has no key/wrap yet (needs a sign-in). */
export async function sealVault(data: unknown): Promise<VaultBlob | null> {
  const key = await readKey();
  const wrap = await readWrap();
  if (!key || !wrap) return null;
  return { v: 2, box: seal(JSON.stringify(data), key), wrap };
}
export async function openVault(blob: VaultBlob): Promise<unknown> {
  const key = await readKey();
  if (!key) return null;
  const t = open(blob.box, key);
  return t ? JSON.parse(t) : null;
}

/* ---------------- encrypted share codes ---------------- */
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SECRET_LEN = 10; // 50 bits; the server also only allows reading one exact id at a time

function shareKey(id: string, secret: string): Uint8Array {
  return nacl.hash(utf8(`studento-share:${id}:${secret}`)).subarray(0, 32);
}
export function newShareSecret(): string {
  return [...nacl.randomBytes(SECRET_LEN)].map((x) => ALPHA[x % 32]).join('');
}
export const sealShare = (data: unknown, id: string, secret: string) => ({ enc: seal(JSON.stringify(data), shareKey(id, secret)) });
export function openShare(stored: unknown, id: string, secret: string): unknown {
  const enc = (stored as { enc?: unknown } | null)?.enc;
  if (typeof enc !== 'string') return stored; // an old plaintext code from before encryption
  const t = open(enc, shareKey(id, secret));
  if (!t) throw new Error('That code did not work. Check it, or ask for a new one.');
  return JSON.parse(t);
}
/** "ABCDEF-GHJKLMNPQR" -> parts. Old 6-char codes have no secret. */
export function splitShareCode(raw: string): { id: string; secret: string } {
  const c = raw.trim().toUpperCase().replace(/[\s-]+/g, '');
  return { id: c.slice(0, 6), secret: c.slice(6) };
}
export const SHARE_CODE_RE = /^[A-HJ-NP-Z2-9]{6}(?:[A-HJ-NP-Z2-9]{10})?$/;
