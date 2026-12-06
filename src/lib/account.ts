/**
 * Accounts: username + password, optional. The app works fully without one (everything lives on
 * the phone). Signed in, your schedule, classes, custom days, school and clock settings are backed
 * up END-TO-END ENCRYPTED (see vault.ts): sealed on the phone with a key the server never sees,
 * restored on a new phone by signing in with the same password. Changes are saved up (debounced).
 * The token lives in SecureStore (Keychain). Everything here fails soft: offline just
 * means "not saved yet".
 */
import * as api from './api';
import { currentUser } from './fb';
import type { PersonalSchedule } from './schedule';
import { getState, restoreShared, setAccount, setPersonal, setPref, setSchool, subscribe, type Prefs } from './store';
import { forgetVaultKey, hasVaultKey, isVaultBlob, openVault, sealVault, unlockVault } from './vault';

/** The 'token' is now just the Firebase uid; the real session is Firebase's own (kept in AsyncStorage). */
async function readToken(): Promise<string | null> {
  return (await currentUser())?.uid ?? null;
}
async function writeToken(_t: string | null) {}

/**
 * After moving to Firebase, people signed in on the old server have no Firebase session yet:
 * sign them out locally once so they sign in again (same username and password).
 */
export async function reconcileSession(): Promise<void> {
  const u = await currentUser();
  if (!u && getState().account) await setAccount(null);
  // Signed in from before encrypted backup: no key on this phone, so sign in once more to make one.
  else if (u && getState().account && !(await hasVaultKey())) {
    void api.logout(u.uid);
    await setAccount(null);
  }
}

export const getToken = readToken;

/** Which settings travel with the account (theme and clock options, not device-only ones). */
const SYNCED_PREFS: (keyof Prefs)[] = ['theme', 'layout', 'seconds', 'h24', 'millis', 'digitSize', 'focus', 'periodNum', 'endTime', 'showDate', 'welcome', 'endWarning', 'tapToggle'];

function snapshot() {
  const s = getState();
  const prefs: Record<string, unknown> = {};
  for (const k of SYNCED_PREFS) prefs[k] = s.prefs[k];
  return {
    schoolId: s.school?.id ?? null,
    scheduleId: s.bellSet?.id ?? null,
    personal: s.personal,
    prefs,
    classNames: s.shared.classNames,
    classDetails: s.shared.classDetails,
    customDays: s.shared.customDays,
  };
}
type Snapshot = ReturnType<typeof snapshot>;

/** Unlock this account's encryption key with the password and turn what the server has into data. */
async function unlockAndRead(password: string, stored: unknown): Promise<Partial<Snapshot> | null> {
  if (!(await unlockVault(password, stored))) throw new api.ApiError("Couldn't unlock your encrypted backup with that password.", 401);
  if (isVaultBlob(stored)) return (await openVault(stored)) as Partial<Snapshot> | null;
  // An old plaintext backup from before encryption: use it once; the next push replaces it with ciphertext.
  return (stored as Partial<Snapshot> | null) ?? null;
}

/** Apply what the server has for this account (on sign-in / restore). */
async function applyServerData(data: Partial<Snapshot> | null | undefined) {
  if (!data) return;
  const shared: Parameters<typeof restoreShared>[0] = {};
  if (data.classNames && typeof data.classNames === 'object') shared.classNames = data.classNames;
  if (data.classDetails && typeof data.classDetails === 'object') shared.classDetails = data.classDetails;
  if (Array.isArray(data.customDays)) shared.customDays = data.customDays;
  if (Object.keys(shared).length) await restoreShared(shared);
  if (data.personal && typeof data.personal === 'object') await setPersonal(data.personal as PersonalSchedule);
  if (data.prefs) for (const k of SYNCED_PREFS) if (k in data.prefs) setPref(k, data.prefs[k] as never);
  if (data.schoolId) {
    try {
      const { school, schedules } = await api.getSchool(data.schoolId);
      const bellSet = schedules.find((x) => x.id === data.scheduleId) ?? schedules[0] ?? null;
      await setSchool(school, bellSet, schedules);
    } catch {
      // Offline: keep whatever school is cached on this phone.
    }
  }
}

export async function signUp(username: string, password: string): Promise<{ owner: boolean }> {
  const r = await api.signup(username, password);
  await writeToken(r.token);
  await unlockVault(password, null);
  await setAccount({ user: r.user, syncedAt: null });
  await pushNow();
  return { owner: !!r.owner };
}

export async function signIn(username: string, password: string): Promise<void> {
  const r = await api.login(username, password);
  await writeToken(r.token);
  const stored = r.data?.data ?? null;
  const data = await unlockAndRead(password, stored);
  await setAccount({ user: r.user, syncedAt: r.data?.updatedAt ?? null });
  if (data) await applyServerData(data);
  if (!isVaultBlob(stored)) await pushNow(); // first encrypted save (overwrites any old plaintext)
}

export async function signOut(): Promise<void> {
  const t = await readToken();
  if (t) void api.logout(t);
  await writeToken(null);
  await forgetVaultKey();
  await setAccount(null);
}

export async function deleteMyAccount(password: string): Promise<void> {
  const t = await readToken();
  if (!t) throw new api.ApiError('Sign in first.', 401);
  await api.deleteAccount(t, password);
  await writeToken(null);
  await forgetVaultKey();
  await setAccount(null);
}

/** Save this phone's data to the account now. Returns false when signed out or offline. */
export async function pushNow(): Promise<boolean> {
  const t = await readToken();
  const acc = getState().account;
  if (!t || !acc) return false;
  try {
    const blob = await sealVault(snapshot());
    if (!blob) return false; // never send plaintext: no key yet means "sign in again"
    const at = await api.putData(t, blob);
    await setAccount({ ...acc, syncedAt: at });
    return true;
  } catch (e) {
    if (e instanceof api.ApiError && e.status === 401) {
      await writeToken(null);
      await setAccount(null);
    }
    return false;
  }
}

/** Debounced auto-save of personal/school/synced prefs while signed in. Returns the unsubscribe. */
export function watchForSync(): () => void {
  let key = '';
  let timer: ReturnType<typeof setTimeout> | null = null;
  const stop = subscribe(() => {
    const s = getState();
    if (!s.loaded || !s.account) return;
    const next = JSON.stringify(snapshot());
    if (next === key) return;
    const first = key === '';
    key = next;
    if (first) return; // the first value is just the loaded state
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pushNow(), 2500);
  });
  return () => {
    stop();
    if (timer) clearTimeout(timer);
  };
}
