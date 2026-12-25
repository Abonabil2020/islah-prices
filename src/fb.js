import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, initializeAuth, inMemoryPersistence, browserSessionPersistence, setPersistence, signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword, reauthenticateWithCredential, EmailAuthProvider, updatePassword, connectAuthEmulator } from 'firebase/auth';
import { getDatabase, ref, get, onValue, push, update, set, query, orderByKey, limitToLast, serverTimestamp, connectDatabaseEmulator } from 'firebase/database';
const mail = u => u.includes('@') ? u.trim() : u.trim().toLowerCase() + '@islah.clinic';
let app, auth, db, stop = [], cfg;
const list = s => { const o = []; s.forEach(c => { o.push({ id: c.key, ...c.val() }); }); return o; };
export const demo = false;
export async function init(onUser) {
  cfg = window.PRICES_FIREBASE;
  if (!cfg || !cfg.apiKey) throw new Error('config');
  app = initializeApp(cfg); auth = getAuth(app); db = getDatabase(app);
  if (__EMU__) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }
  await setPersistence(auth, browserSessionPersistence);
  onAuthStateChanged(auth, u => {
    stop.forEach(f => f()); stop = [];
    if (!u) return onUser(null);
    stop.push(onValue(ref(db, 'staff/' + u.uid), s => {
      const v = s.val();
      if (v && v.active === true) onUser({ uid: u.uid, ...v }); else { onUser(null, 'denied'); signOut(auth); }
    }, () => { onUser(null, 'denied'); signOut(auth); }));
  });
}
export const login = (u, p) => signInWithEmailAndPassword(auth, mail(u), p);
export const logout = () => signOut(auth);
export async function changePw(oldP, newP) { const u = auth.currentUser; await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, oldP)); await updatePassword(u, newP); }
export const catalog = (cb, err) => { stop.push(onValue(ref(db, 'catalog'), s => cb(list(s)), err)); };
export const price = async p => (await get(ref(db, 'prices/' + p))).val();
export const allPrices = async () => (await get(ref(db, 'prices'))).val() || {};
export const log = (t, q) => set(push(ref(db, 'log')), { u: auth.currentUser.uid, at: serverTimestamp(), t, ...(q ? { q: q.slice(0, 100) } : {}) }).catch(() => {});
export const logs = async () => list(await get(query(ref(db, 'log'), orderByKey(), limitToLast(300)))).reverse();
export const changes = async () => list(await get(query(ref(db, 'changes'), orderByKey(), limitToLast(60)))).reverse();
export const newId = () => push(ref(db, 'catalog')).key;
export async function apply(note, items, cat = {}) {
  const cid = push(ref(db, 'changes')).key, up = { lastChange: cid, ['changes/' + cid]: { at: serverTimestamp(), by: auth.currentUser.uid, note, ...(Object.keys(items).length ? { items } : {}) } };
  for (const p in items) up['prices/' + p] = items[p].new;
  for (const id in cat) up['catalog/' + id] = cat[id];
  await update(ref(db), up);
}
export const staff = async () => list(await get(ref(db, 'staff')));
export async function addStaff({ name, user, pw, role }) {
  const a2 = initializeApp(cfg, 'new' + Date.now());
  try {
    const au = initializeAuth(a2, { persistence: inMemoryPersistence });
    if (__EMU__) connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true });
    const c = await createUserWithEmailAndPassword(au, mail(user), pw);
    await set(ref(db, 'staff/' + c.user.uid), { name, user: user.trim(), role, active: true });
  } finally { await deleteApp(a2); }
}
export const setStaff = (uid, v) => set(ref(db, 'staff/' + uid), v);
