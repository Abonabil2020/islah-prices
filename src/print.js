import { parts, codes } from './search.js';
// لايحة للطباعة بنفس شكل اللايحة المجمعة (A4)
const C = { 'خدمات الخلع': '#0f7a12', 'خدمات الحشو': '#b8430c', 'تنظيف وتلميع الأسنان': '#00786a', 'خدمات أسنان عامة': '#37474f', 'خزينة التركيبات': '#7b1690', 'خدمات علاج اللثة': '#1f4fa8', 'طرابيش الأسنان': '#5d4037', 'عمليات أسنان بسيطة': '#c2185b', 'خزينة التقويمات': '#9c0560', 'عيادة الجراحة': '#37474f', 'عيادة التخاطب': '#5d4037', 'عيادة التغذية العلاجية': '#c2185b', 'عيادة الصدر': '#9c0560', 'عيادة الرمد': '#00695c', 'عيادة العظام': '#283593', 'عيادة النساء والتوليد': '#a31515', 'عيادة القلب': '#1f4fa8', 'عيادة المسالك البولية': '#455a64', 'عيادة الأنف والأذن والحنجرة': '#b8430c', 'عيادة الجلدية والتناسلية والذكورة': '#7b1690', 'عيادة إستقبال الطوارئ': '#0f7a12', 'عيادة العلاج الطبيعي': '#8d5a00', 'عيادة الاطفال': '#00786a', 'أسعار الكشف': '#1f4fa8', 'وحدة الحضانات': '#a31515', 'الأشعة التليفزيونية': '#0a5f94', 'الأشعة العادية': '#7a0b50' };
const PAL = [...new Set(Object.values(C))];
const DENT = new Set(Object.keys(C).slice(0, 9)), EXTRA = new Set(['أسعار الكشف', 'وحدة الحضانات']);
export const DENTAL = 'عيادة الأسنان', dental = s => DENT.has(s) || s.includes('أسنان');
export const color = s => s === DENTAL ? '#1d6a72' : C[s] || '#963455';
const group = s => s.startsWith('الأشعة') ? 3 : dental(s) ? 0 : EXTRA.has(s) ? 2 : 1;
const TITLE = ['لائحة أسعار خدمات عيادة الأسنان', 'لائحة أسعار إجراءات العيادات', 'لائحة أسعار الكشف والحضانات', 'لائحة أسعار الأشعة'];
const H = 1030, HEAD = 44, MIN = 11.4; // بالبكسل على صفحة 794×1123
// أحسن تقسيم متتالي للأقسام على 3 أعمدة بحيث أطول عمود يبقى أقصر ما يمكن
function split(secs, k) {
  const h = secs.map(s => s.rows.length + 3); let best = null;
  const go = (i, left, cols, mx) => { if (best && mx >= best.mx) return; if (left === 1) { const t = h.slice(i).reduce((a, b) => a + b, 0), m = Math.max(mx, t); if (!best || m < best.mx) best = { mx: m, cols: [...cols, secs.slice(i)] }; return; } let t = 0; for (let j = i; j <= secs.length - left; j++) { t += h[j]; go(j + 1, left - 1, [...cols, secs.slice(i, j + 1)], Math.max(mx, t)); } };
  go(0, k, [], 0); return best.cols;
}
const calc = (cols, hd) => Math.min(...cols.map(c => (H - c.length * hd) / c.reduce((a, s) => a + s.rows.length, 0)));
const rowH = cols => { const x = calc(cols, HEAD); return x <= 22 ? x : Math.min(56, Math.max(22, calc(cols, 66))); };
function pages(secs) {
  if (secs.length === 1) { // قسم لوحده: عمود أو أكتر من غير تكرار العنوان
    const s = secs[0], n = s.rows.length, k = n <= 34 ? 1 : n <= 76 ? 2 : 3, per = 76 * 3, out = [];
    for (let i = 0; i < n; i += per) { const r = s.rows.slice(i, i + per), m = Math.ceil(r.length / k); out.push(Array.from({ length: k }, (_, j) => [{ ...s, rows: r.slice(j * m, j * m + m) }]).filter(c => c[0].rows.length)); }
    return out;
  }
  const cols = split(secs, Math.min(3, secs.length));
  if (rowH(cols) >= MIN) return [cols];
  const half = secs.reduce((a, s) => a + s.rows.length, 0) / 2; let t = 0, i = 0; while (i < secs.length - 1 && (i === 0 || t + secs[i].rows.length <= half)) t += secs[i++].rows.length;
  return [...pages(secs.slice(0, i)), ...pages(secs.slice(i))];
}
// أشعة ليها كذا وضع: جدول، كل أشعة في سطر وكل وضع في عمود
function viewsPage(s, P, foot, h) {
  const vs = [], by = new Map(); s.rows.forEach(x => { const p = parts(x); if (!vs.includes(p.view)) vs.push(p.view); if (!by.has(p.ar)) by.set(p.ar, { en: p.en, v: {} }); by.get(p.ar).v[p.view] = x; });
  const num = v => parseInt(v) || ['', 'وضع واحد', 'وضعين'].indexOf(v); vs.sort((a, b) => num(a) - num(b));
  const all = [...by], out = []; for (let i = 0; i < all.length; i += 52) out.push(all.slice(i, i + 52));
  return out.map(l => `<div class="pg vw" style="--r:${Math.min(30, 965 / l.length).toFixed(2)}px;--c:${s.c};--n:${vs.length}"><h1>${h(TITLE[3])}</h1><h2>${h(s.s)}</h2><p class="vh"><span>اسم الأشعة</span>${vs.map(v => `<em>${h(v || 'السعر')}</em>`).join('')}</p>${l.map(([ar, o]) => `<p><span><bdi>${h(ar)}</bdi><small>${h(o.en)}</small></span>${vs.map(v => { const x = o.v[v]; return x ? `<em data-id="${h(x.id)}"><i>${h(codes(x).join(' / '))}</i><b>${h(P[x.p])}</b></em>` : '<em class="no">—</em>'; }).join('')}</p>`).join('')}<footer>${h(foot)}</footer></div>`).join('');
}
export function paper(cat, P, only, foot, h) {
  const by = new Map(); [...cat].filter(x => !x.off && (!only || x.s === only)).sort((a, b) => a.o - b.o).forEach(x => { if (!by.has(x.s)) by.set(x.s, []); by.get(x.s).push(x); });
  const all = [...by].map(([s, rows], i) => ({ s, rows, c: C[s] || PAL[i % PAL.length] }));
  const views = s => s.rows.some(x => parts(x).view);
  return [0, 1, 2, 3].flatMap(g => { const secs = all.filter(x => group(x.s) === g && !views(x)); return secs.length ? pages(secs).map(p => [g, p]) : []; }).map(([g, cols]) => {
    const r = rowH(cols), one = cols.length === 1, big = r >= 22;
    return `<div class="pg${one ? ' one' : ''}${big ? ' big' : ''}" style="--r:${r.toFixed(2)}px;--f:${Math.min(r * .8, 7 + r * .33).toFixed(2)}px"><h1>${h(TITLE[g])}</h1><div class="pc">${cols.map(c => `<div>${c.map(s => `<div class="ps" style="--c:${s.c}"><h2>${h(s.s)}</h2><p class="ph"><span>اسم الخدمة</span><i>الكود</i><b>السعر</b></p>${s.rows.map(x => `<p data-id="${h(x.id)}"><span><bdi>${h(parts(x).ar)}${parts(x).en ? ` <small>${h(parts(x).en)}</small>` : ''}</bdi></span><i><bdi>${h(x.c)}</bdi></i><b>${h(P[x.p])}</b></p>`).join('')}</div>`).join('')}</div>`).join('')}</div><footer>${h(foot)}</footer></div>`;
  }).join('') + all.filter(views).map(s => viewsPage(s, P, foot, h)).join('');
}
// تصغير الأسماء الطويلة عشان تدخل في السطر
export function fit(root) { root.querySelectorAll('.ps span,.ps i').forEach(e => { const b = e.firstElementChild; if (!b) return; const w = b.offsetWidth, m = e.clientWidth; if (w <= m) return; if (m / w < .8 && e.closest('.big')) b.style.cssText = 'display:block;white-space:normal;line-height:1.15;font-size:72%'; else b.style.fontSize = Math.floor(m / w * 98) + '%'; }); }
