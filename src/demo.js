// نسخة تجربة: بيانات وهمية في الذاكرة بس
const D = [['خدمات تجريبية أ', [['خلع عادي', 110], ['خلع جراحي', 730], ['حشو عادي', 340], ['حشو عصب', 910], ['تنظيف أسنان', 260], ['طربوش مؤقت', 190], ['Night guard', 1230]]], ['خدمات تجريبية ب', [['غيار جرح صغير', 45], ['غيار جرح كبير', 95], ['فك غرز', 65], ['غرز جراحية', 215], ['فتح خراج', 185], ['اقتلاع ظفر', 235]]], ['خدمات تجريبية ج', [['رسم قلب', 125], ['إيكو', 410], ['إيكو أطفال', 520], ['هولتر يوم', 370], ['قياس سكر', 15]]], ['خدمات تجريبية د', [['غسيل أذن', 85], ['شفط أذنين', 145], ['فحص قاع العين', 105], ['قياس ضغط العين', 75], ['جلسة علاج طبيعي', 135], ['جلسة ليزر', 245]]]];
let cat = [], pr = {}, ch = [], lg = [], me = null, on, cb, k = 0;
D.forEach(([s, l]) => l.forEach(([n, p]) => { k++; cat.push({ id: 'd' + k, n, c: String(900 + k), s, p: 'p' + (900 + k), o: k }); pr['p' + (900 + k)] = p; }));
const R = window.PRICES_PREVIEW; // نسخة مراجعة خاصة: اللايحة بتتحقن من بره الكود
if (R) { cat = Object.entries(R.catalog).map(([id, v]) => ({ id, ...v })); pr = { ...R.prices }; }
let st = [{ id: 'a', name: 'المدير (تجربة)', user: 'admin', role: 'admin', active: true, pw: '12345678' }, { id: 'b', name: 'موظف (تجربة)', user: 'user', role: 'staff', active: true, pw: '12345678' }];
if (R) st[0].name = 'المدير';
const cp = x => JSON.parse(JSON.stringify(x)), W = v => new Promise(r => setTimeout(() => r(cp(v)), 40));
export const demo = true;
export const init = async f => { on = f; f(null); };
export const login = async (u, p) => { const s = st.find(x => x.user === u.trim().toLowerCase() && x.pw === p); if (!s) throw { code: 'auth/invalid-credential' }; if (!s.active) return on(null, 'denied'); me = s; on({ uid: s.id, ...s }); };
export const logout = async () => { me = null; on(null); };
export const changePw = async (o, n) => { if (me.pw !== o) throw { code: 'auth/invalid-credential' }; me.pw = n; };
export const catalog = f => { cb = f; f(cp(cat)); };
export const price = p => W(pr[p] ?? null);
export const allPrices = () => W(pr);
export const log = async (t, q) => { lg.unshift({ id: 'l' + lg.length, u: me.id, at: Date.now(), t, q }); };
export const logs = () => W(lg); export const changes = () => W(ch); export const newId = () => 'n' + ++k;
export async function apply(note, items, c = {}) { ch.unshift({ id: 'c' + ch.length, at: Date.now(), by: me.id, note, items: cp(items) }); for (const p in items) pr[p] = items[p].new; for (const id in c) { cat = cat.filter(x => x.id !== id); cat.push({ id, ...c[id] }); } cb(cp(cat)); }
export const staff = () => W(st);
export const addStaff = async ({ name, user, pw, role }) => { if (st.some(x => x.user === user)) throw { code: 'auth/email-already-in-use' }; st.push({ id: 's' + ++k, name, user, pw, role, active: true }); };
export const setStaff = async (id, v) => { Object.assign(st.find(x => x.id === id), v); };
