export const norm = s => String(s).toLowerCase()
  .replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[^0-9a-z\u0621-\u064a]+/g, ' ').trim();
const bare = w => w.length > 4 && w.startsWith('ال') ? w.slice(2) : w;
const near = (a, b) => { // فرق حرف واحد
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
};
// الاسم ممكن يبقى: عربي · إنجليزي · وضع الأشعة. والكود ممكن يبقى: يمين / يسار
export const parts = x => { const [ar, en = '', view = ''] = String(x.n).split(' · '); return { ar, en, view }; };
export const codes = x => String(x.c || '').split(' / ').filter(Boolean);
const ALSO = { 'الأشعة التليفزيونية': 'سونار تلفزيون', 'الأشعة العادية': 'xray ray' };
export const index = list => list.map(x => ({ x, n: norm(x.n), words: norm(x.n).split(' ').map(bare), sw: norm(x.s + ' ' + (ALSO[x.s] || '')).split(' ').map(bare), c: codes(x).map(norm) }));
export function find(ix, q, section) {
  const nq = norm(q), toks = nq.split(' ').filter(Boolean).map(bare);
  const pool = section ? ix.filter(e => typeof section === 'function' ? section(e.x.s) : e.x.s === section) : ix;
  if (!toks.length) return section ? pool.map(e => e.x) : [];
  const run = fuzzy => pool.map(e => {
    if (e.c.includes(nq)) return [1000, e.x];
    let sc = e.n === nq ? 200 : e.n.replace(/ \d+$/, '') === nq ? 100 : e.n.startsWith(nq) ? 50 : 0;
    for (const t of toks) {
      if (e.words.includes(t)) sc += 12;
      else if (e.words.some(w => w.startsWith(t))) sc += 8;
      else if (t.length > 1 && e.words.some(w => w.includes(t))) sc += 4;
      else if (e.sw.some(w => w.startsWith(t))) sc += 2;
      else if (fuzzy && t.length > 3 && e.words.some(w => near(w, t))) sc += 1;
      else return null;
    }
    return [sc, e.x];
  }).filter(Boolean).sort((a, b) => b[0] - a[0] || a[1].o - b[1].o).map(r => r[1]);
  const r = run(false); return r.length ? r : run(true);
}
// حساب السعر الجديد
export function newPrice(old, kind, val, step) {
  const raw = kind === 'pct+' ? old * (100 + val) / 100 : kind === 'pct-' ? old * (100 - val) / 100 : kind === 'amt+' ? old + val : kind === 'amt-' ? old - val : val;
  const r = kind === 'set' ? raw : Math.floor(raw / step + 0.5 + 1e-9) * step;
  return Math.max(0, Math.round(r * 100) / 100);
}
