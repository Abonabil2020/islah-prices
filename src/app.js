import * as B from 'backend';
import { index, find, newPrice, norm, parts, codes } from './search.js';
import { icon } from './icons.js';
import { film, isX, region, regions, split } from './film.js';
import { paper, fit, color, DENTAL, dental } from './print.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = n => n == null ? '—' : Number(n).toLocaleString('en-US');
const when = t => new Date(t).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const MAX = 15, IDLE = 10 * 60e3;
let me = null, cat = [], ix = [], sec = '', cart = new Map(), tab = 'find', P = {}, sel = new Set(), names = {}, seq = 0, idle, logT, lastLog = '';
const cache = new Map();
const price = async p => { const c = cache.get(p); if (c && Date.now() - c.t < 60e3) return c.v; const v = await B.price(p); cache.set(p, { t: Date.now(), v }); return v; };
const toast = (m, bad) => { const t = $('#toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(t.k); t.k = setTimeout(() => t.className = '', 3500); };
const errMsg = e => ({ 'auth/invalid-credential': 'اسم المستخدم أو كلمة السر غلط', 'auth/wrong-password': 'كلمة السر غلط', 'auth/user-not-found': 'اسم المستخدم أو كلمة السر غلط', 'auth/invalid-email': 'اسم المستخدم مكتوب غلط (إنجليزي من غير مسافات)', 'auth/too-many-requests': 'محاولات كتير غلط. استنى شوية وجرب تاني', 'auth/network-request-failed': 'مفيش إنترنت', 'auth/email-already-in-use': 'اسم المستخدم ده موجود قبل كده', 'auth/weak-password': 'كلمة السر ضعيفة', rules: 'ماتحفظش. انشر قواعد Firebase الجديدة الأول' }[e && e.code] || 'حصلت مشكلة وماتمش الحفظ. جرب تاني');
const busy = async (b, f) => { b.disabled = true; try { await f(); } catch (e) { toast(errMsg(e), 1); } finally { b.disabled = false; } };
const admin = () => me && me.role === 'admin';
const canPrint = () => admin() || !!me && me.print === true;
const sections = () => [...new Set([...cat].sort((a, b) => a.o - b.o).map(x => x.s))];

/* الدخول والخروج */
function reset() { cat = []; open = false; found = []; shown = 0; $('#more').hidden = true; ix = []; sec = ''; reg = ''; cart.clear(); P = {}; sel.clear(); names = {}; cache.clear(); lastLog = ''; clearTimeout(logT); clearTimeout(idle); seq++; tab = 'find'; $('#q').value = ''; ['#res', '#home', '#film', '#chips', '#cart', '#adminBody', '#wm', '#hint', '#paper'].forEach(s => $(s).innerHTML = ''); $$('dialog').forEach(d => d.close()); }
function onUser(u, why) {
  const was = me && u && me.uid === u.uid && me.role === u.role && !!me.print === !!u.print; me = u;
  if (was) return;
  reset();
  document.body.className = u ? 'in' + (admin() ? ' adm' : '') + (canPrint() ? ' prn' : '') : 'out';
  if (!u) { $('#pw').value = ''; if (why) $('#lerr').textContent = 'الحساب ده مش مسموحله يدخل. كلم المدير.'; return; }
  $('#lerr').textContent = ''; $('#who').textContent = u.name;
  $('#wm').innerHTML = `<span>${h(u.name)} · ${h(u.user)}</span>`.repeat(60);
  B.log('login'); poke(); show('find');
  B.catalog(c => { cat = c; ix = index(c.filter(x => !x.off)); chips(); search(); if (tab === 'prices') prices(); if (tab === 'print') printTab(); }, () => {});
}
const poke = () => { clearTimeout(idle); if (me) idle = setTimeout(() => { B.logout(); $('#lerr').textContent = 'خرجنا تلقائي عشان الجهاز كان ساكت'; }, IDLE); };
['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (me && hid && Date.now() - hid > IDLE) B.logout(); });
$('#lf').onsubmit = e => { e.preventDefault(); $('#lerr').textContent = ''; const b = $('#lf button'); b.disabled = true; Promise.resolve(B.login($('#us').value, $('#pw').value)).catch(x => $('#lerr').textContent = errMsg(x)).finally(() => b.disabled = false); };
$('#out').onclick = () => B.logout();
$('#mypw').onclick = () => { dlg(`<h2>تغيير كلمة السر</h2><label>كلمة السر الحالية<input type="password" id="p0" autocomplete="current-password"></label><label>الجديدة (8 حروف أو أكتر)<input type="password" id="p1" autocomplete="new-password"></label>`, 'حفظ', async () => { if ($('#p1').value.length < 8) return toast('كلمة السر لازم 8 حروف أو أكتر', 1), false; await B.changePw($('#p0').value, $('#p1').value); toast('كلمة السر اتغيرت'); }); };

/* البحث */
// أقسام الأسنان متجمعة تحت «عيادة الأسنان»، وبتتفتح لما تدوس عليها
let open = false;
const rad = s => s.startsWith('الأشعة'), size = f => ix.filter(e => f(e.x.s)).length;
function chips() {
  const all = sections(), den = all.filter(dental), many = den.length > 1;
  const btn = (s, n, cls = '', arrow = '') => `<button data-s="${h(s)}" class="${cls}${s === sec ? ' on' : ''}" style="--c:${color(s)}"${arrow ? ` aria-expanded="${open}"` : ''}>${cls === 'kid' ? '' : icon(s)}<span>${h(s || 'كل الأقسام')}</span><i>${n}</i>${arrow}</button>`;
  const one = s => btn(s, size(x => x === s)), arrow = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const teeth = () => btn(DENTAL, size(dental), 'par', arrow) + (open ? den.filter(d => d !== DENTAL).map(d => btn(d, size(x => x === d), 'kid')).join('') : '');
  $('#chips').innerHTML = btn('', ix.length) + all.map((s, k) => (rad(s) && !rad(all[k - 1] || '') ? '<b class="gh">الأشعة</b>' : '') + (!many || !dental(s) ? one(s) : s === den[0] ? teeth() : '')).join('');
}
// لوحة الأقسام: بتظهر قبل ما تبحث أو تختار قسم
function home() {
  const all = sections(), den = all.filter(dental), rays = all.filter(rad), kashf = 'أسعار الكشف', many = den.length > 1;
  const n = s => size(x => x === s), sub = s => `<button data-s="${h(s)}"><span>${h(s)}</span><i>${n(s)}</i></button>`;
  const tile = (s, cls = '') => `<button class="tl ${cls}" data-s="${h(s)}" style="--c:${color(s)}">${icon(s)}<span>${h(s)}</span><i>${n(s)}</i></button>`;
  const block = (t, ic, c, cls, l, head) => `<div class="bk ${cls}" style="--c:${c}">${head ? `<button class="bh" data-s="${h(head)}">${icon(ic)}<span>${h(t)}</span><i>${l.reduce((a, s) => a + n(s), 0)}</i></button>` : `<div class="bh">${icon(ic)}<span>${h(t)}</span><i>${l.reduce((a, s) => a + n(s), 0)}</i></div>`}<div class="bs">${l.map(sub).join('')}</div></div>`;
  const top = (many ? block(DENTAL, DENTAL, color(DENTAL), 'den', den.filter(s => s !== DENTAL), DENTAL) : '') + (all.includes(kashf) ? tile(kashf, 'wide') : '') + (rays.length > 1 ? block('الأشعة', rays.at(-1), color(rays.at(-1)), 'ray', rays) : '');
  const rest = all.filter(s => s !== kashf && !(many && dental(s)) && !(rays.length > 1 && rad(s)));
  return `${top ? `<div class="ht">${top}</div>` : ''}<div class="hg">${rest.map(s => tile(s)).join('')}</div>`;
}
const pick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset.s; open = s === DENTAL ? sec !== DENTAL || !open : dental(s); sec = s; reg = ''; chips(); search(); const el = s === DENTAL && !open ? null : $('#chips .on'); if (el) { const c = $('#chips'), k = innerWidth < 900; if (k) { const a = el.getBoundingClientRect(), z = c.getBoundingClientRect(); c.scrollLeft += s === DENTAL ? a.right - z.right + 12 : (a.left + a.right - z.left - z.right) / 2; } else if (el.offsetTop < c.scrollTop || el.offsetTop + el.offsetHeight > c.scrollTop + c.clientHeight) c.scrollTop = el.offsetTop - 60; } };
$('#chips').onclick = $('#home').onclick = pick;
let found = [], shown = 0;
function search() {
  const q = $('#q').value, R = regions(sec), hit = find(ix, q, sec === DENTAL ? dental : sec), cnt = i => hit.filter(x => region(x) === i).length;
  if (reg !== '' && norm(q)) reg = '';
  const r = !R.length ? hit : reg !== '' ? hit.filter(x => region(x) === reg) : norm(q) ? hit : hit.map((x, i) => [region(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]); seq++; last = -1;
  { const on = !!R.length && !norm(q); $('#film').classList.toggle('go', on && filmed !== sec); filmed = on ? sec : ''; }
  $('.rs').classList.toggle('ray', !!R.length && !norm(q)); $('.rs').classList.toggle('xs', isX(sec)); $('#film').innerHTML = R.length && !norm(q) ? film(sec, reg, cnt, h) : ''; found = r; shown = 0;
  scrollTo(0, 0);
  $('#hint').textContent = !cat.length ? 'اللايحة لسه فاضية' : !norm(q) && !sec ? 'اكتب اسم الخدمة أو الكود، أو اختار قسم' : !r.length ? 'مفيش خدمة بالاسم ده. جرب كلمة تانية أو شيل فلتر القسم' : `${r.length} ${norm(q) ? 'نتيجة' : 'خدمة'}`;
  $('#sect').textContent = sec; $('#sect').style.setProperty('--c', color(sec)); $('#sect').hidden = !sec;
  clearTimeout(logT); const key = (sec ? sec + ': ' : '') + q.trim();
  if (norm(q).length > 1 || (sec && !norm(q))) logT = setTimeout(() => { if (key !== lastLog) { lastLog = key; B.log('search', key); } }, 1500);
  const front = !!cat.length && !sec && !norm(q); $('.cols').classList.toggle('front', front); $('#back').hidden = front || !cat.length; if (!$('#back').hidden && !history.state?.in) history.pushState({ in: 1 }, ''); $('#home').innerHTML = front ? home() : '';
  { const b = $('.rh'); b.classList.toggle('big', !!sec); b.style.setProperty('--c', color(sec)); b.querySelector('svg')?.remove(); if (sec) b.insertAdjacentHTML('beforeend', icon(sec === DENTAL || !dental(sec) ? sec : DENTAL)); }
  $('#res').innerHTML = ''; return more();
}
const label = x => { const p = parts(x); return p.ar + (p.view ? ' · ' + p.view : ''); };
const code = x => { const c = codes(x); return c.length === 2 ? `<span class="rl r"><small>يمين</small><bdi>${h(c[0])}</bdi></span> <span class="rl l"><small>يسار</small><bdi>${h(c[1])}</bdi></span>` : `<small>كود</small><bdi>${h(x.c)}</bdi>`; };
const same = (a, b) => a && b && a.s === b.s && parts(a).view && parts(b).view && parts(a).ar === parts(b).ar;
const cost = x => `<strong data-p="${h(x.p)}">…</strong><button class="add" aria-label="أضف للحساب">+</button>`;
const row = x => `<li data-id="${h(x.id)}" style="--c:${color(x.s)}"><span class="cd${!x.c ? ' no' : x.c.length > 4 ? ' lg' : ''}">${x.c ? code(x) : '<small>بدون كود</small>'}</span><div><b><bdi>${h(parts(x).ar)}</bdi></b>${parts(x).en ? `<small class="en"><bdi>${h(parts(x).en)}</bdi></small>` : ''}${sec && sec !== DENTAL ? '' : `<small class="sn">${h(x.s)}</small>`}</div>${cost(x)}</li>`;
// كروت الأشعة: اسم العضو كبير، ولون المنطقة، وكل وضع بكوده وسعره
const tone = x => regions(x.s)[region(x)]?.[1] || color(x.s);
const who = x => { const [a, b] = split(parts(x).ar), where = sec ? '' : `<small class="sn">${h(x.s)}</small>`; return `<div class="xh"><b><bdi>${a ? `<small>${h(a)} </small>` : ''}${h(b)}</bdi></b><small class="en"><bdi>${h(parts(x).en)}</bdi></small>${where}</div>`; };
const bars = v => { const n = parseInt(v) || (v === 'وضعين' ? 2 : 1); return `<u aria-hidden="true">${'<s></s>'.repeat(Math.min(n, 9))}</u>`; };
const card = l => `<li class="xr" style="--c:${tone(l[0])}">${who(l[0])}<div class="xv n${l.length}">${l.map(x => `<div class="xc" data-id="${h(x.id)}"><em>${h(parts(x).view)}${bars(parts(x).view)}</em>${cost(x)}<span class="cx">${code(x)}</span></div>`).join('')}</div></li>`;
const scan = x => `<li class="xu" data-id="${h(x.id)}" style="--c:${tone(x)}">${who(x)}<div class="xp"><span class="cx">${x.c ? code(x) : '<small>بدون كود</small>'}</span>${cost(x)}</div></li>`;
let reg = '', last = -1, filmed = '';
const draw = l => { const x = l[0], i = region(x), g = grouped() && i !== last ? regions(sec)[last = i] : null; return (g ? `<li class="xg" style="--c:${g[1]}"><h3>${h(g[0])}</h3>${reg === '' ? '' : '<button class="all">عرض الكل</button>'}</li>` : '') + (parts(x).view ? card(l) : regions(x.s).length ? scan(x) : row(x)); };
// كل كارت بياخد ارتفاعه بالظبط، فالكروت بتقفل على بعضها من غير فراغات
const fitLi = new ResizeObserver(l => l.forEach(e => e.target.style.setProperty('--sp', Math.ceil(e.target.offsetHeight) + 12)));
const grouped = () => regions(sec).length && !norm($('#q').value);
function toReg(v) { reg = v; search(); const f = $('#film'), side = getComputedStyle(f).position === 'sticky'; if (v !== '' && !side) $('#res').scrollIntoView(); }
$('#film').onclick = e => { const b = e.target.closest('[data-r]'); if (b) toReg(b.dataset.r === '' || +b.dataset.r === reg ? '' : +b.dataset.r); };
// كل دفعة 15: أسعار الدفعة بس هي اللي بتتقري من القاعدة
async function more() {
  let end = Math.min(shown + MAX, found.length); while (same(found[end - 1], found[end])) end++;
  const my = seq, top = found.slice(shown, end); shown = end;
  const gs = []; top.forEach(x => same(gs.at(-1)?.[0], x) ? gs.at(-1).push(x) : gs.push([x]));
  $('#res').insertAdjacentHTML('beforeend', gs.map(draw).join('')); if (regions(sec).length) $$('#res > li').forEach(e => fitLi.observe(e));
  $('#more').hidden = shown >= found.length; $('#more').textContent = `ظاهر ${shown} من ${found.length}`;
  eye.unobserve($('#more')); eye.observe($('#more'));
  await Promise.all([...new Set(top.map(x => x.p))].map(async p => { let v; try { v = fmt(await price(p)); } catch { v = 'مش متاح'; } if (my === seq) $$(`#res [data-p="${CSS.escape(p)}"]`).forEach(e => { e.textContent = v; }); }));
}
const eye = new IntersectionObserver(l => { if (l.at(-1).isIntersecting && !$('#more').hidden) more(); }, { rootMargin: '500px' });
addEventListener('scroll', () => { $('#up').hidden = scrollY < 200; }, { passive: true });
// كل ضغطة بتطلع شاشة واحدة، والضغطات السريعة بتتجمع
let upTo = 0, upAt = 0;
$('#up').onclick = () => { const from = Date.now() - upAt < 700 ? Math.min(upTo, scrollY) : scrollY; upAt = Date.now(); upTo = Math.max(0, from - (innerHeight - 200)); scrollTo({ top: upTo, behavior: 'smooth' }); };
// الرجوع للوحة الأقسام: الزرار، واللوجو، وتبويب البحث، وزرار الرجوع في الجهاز
const goHome = () => { if (!cat.length) return; clearTimeout(deb); $('#q').value = ''; sec = reg = ''; open = false; chips(); if (tab !== 'find') show('find'); else search(); scrollTo(0, 0); };
$('#back').onclick = $('#hm').onclick = goHome;
addEventListener('popstate', () => { if ($('#dlg').open) $('#dlg').close(); goHome(); });
let deb; $('#q').oninput = () => { clearTimeout(deb); deb = setTimeout(search, 120); };
$('#clr').onclick = () => { $('#q').value = ''; search(); $('#q').focus(); };
$('#res').onclick = async e => { if (e.target.closest('.all')) return toReg(''); const b = e.target.closest('.add'); if (!b) return; const id = b.closest('[data-id]').dataset.id, x = cat.find(c => c.id === id); let v; try { v = await price(x.p); } catch { v = null; } if (v == null) return toast('السعر مش متاح', 1); const c = cart.get(id) || { x, v, n: 0 }; c.n++; c.v = v; cart.set(id, c); drawCart(); };
function drawCart() {
  if (!cart.size) { $('#cart').className = ''; return $('#cart').innerHTML = ''; }
  let t = 0, n = 0; const li = [...cart].map(([id, c]) => { t += c.v * c.n; n += c.n; return `<li data-id="${h(id)}"><span><bdi>${h(label(c.x))}</bdi>${c.x.c ? `<small>${codes(c.x).length === 2 ? `يمين <b>${h(codes(c.x)[0])}</b> · يسار <b>${h(codes(c.x)[1])}</b>` : `كود <b>${h(c.x.c)}</b>`}</small>` : ''}</span><span class="qty"><button data-d="1" aria-label="زود">+</button>${c.n}<button data-d="-1" aria-label="قلل">−</button></span><b>${fmt(c.v * c.n)}</b></li>`; }).join('');
  $('#cart').innerHTML = `<button class="ch" aria-label="تفاصيل الحساب"><span>حساب المريض<small>${n} خدمة</small></span><b class="tot">${fmt(t)}</b><i>▲</i></button><div class="cb"><ul>${li}</ul><button id="cc" class="lnk">مسح الكل</button></div>`;
}
$('#cart').onclick = e => { if (e.target.closest('.ch')) return $('#cart').classList.toggle('open'); if (e.target.id === 'cc') { cart.clear(); return drawCart(); } const d = e.target.dataset.d; if (!d) return; const id = e.target.closest('li').dataset.id, c = cart.get(id); c.n += +d; if (c.n < 1) cart.delete(id); drawCart(); };

/* نافذة عامة */
function dlg(html, ok, fn, wide) { const d = $('#dlg'); d.className = wide ? 'wide' : ''; d.innerHTML = `<form method="dialog">${html}<div class="act"><button type="submit" class="pri">${ok}</button><button type="button" class="sec" id="dx">إلغاء</button></div></form>`; $('#dx').onclick = () => d.close(); d.firstChild.onsubmit = e => { e.preventDefault(); busy(d.querySelector('.pri'), async () => { if (await fn() !== false) d.close(); }); }; d.showModal(); }

/* الإدارة */
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { if (b.dataset.t === 'find' && tab === 'find') return goHome(); show(b.dataset.t); scrollTo(0, 0); } };
async function show(t) { if (!(t === 'find' || admin() || t === 'print' && canPrint())) t = 'find'; tab = t; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#find').hidden = $('.hero').hidden = t !== 'find'; $('#adminBody').hidden = t === 'find'; $('#paper').innerHTML = ''; if (t === 'find') { cache.clear(); search(); return; } $('#adminBody').innerHTML = '<p class="hint">بيحمّل…</p>'; try { await ({ prices, staff, log: logTab, print: printTab })[t](); } catch { $('#adminBody').innerHTML = '<p class="hint">ماقدرناش نحمّل. افتح الصفحة تاني.</p>'; } }
let fq = '', fs = '';
async function prices() {
  P = await B.allPrices(); if (tab !== 'prices') return;
  if (!cat.length) { $('#adminBody').innerHTML = '<div class="card"><h2>اللايحة فاضية</h2><p>اختار ملف اللايحة اللي استلمته (prices-import.json). الأسعار بتروح لقاعدة البيانات المقفولة على طول.</p><input type="file" id="imp" accept=".json"></div>'; $('#imp').onchange = importFile; return; }
  $('#adminBody').innerHTML = `<div class="bar fl"><input id="fq" type="search" placeholder="فلتر بالاسم أو الكود" value="${h(fq)}"><select id="fs" aria-label="القسم"><option value="">كل الأقسام</option>${sections().map(s => `<option ${s === fs ? 'selected' : ''}>${h(s)}</option>`).join('')}</select><button class="sec" id="nw">+ خدمة</button><label class="sec up">إضافة من ملف<input type="file" id="imp" accept=".json" hidden></label></div>
  <label class="allr"><input type="checkbox" id="all"><span id="alt"></span></label>
  <table id="pt"><tbody></tbody></table>
  <div class="bulk" id="bulk" hidden><div class="bt"><b id="cnt"></b><button class="lnk" id="bx">إلغاء التحديد</button></div><select id="bk" aria-label="نوع التغيير"><option value="pct+">زيادة %</option><option value="pct-">تخفيض %</option><option value="amt+">زيادة مبلغ</option><option value="amt-">تخفيض مبلغ</option><option value="set">سعر ثابت</option></select><input id="bv" type="number" min="0" step="any" inputmode="decimal" placeholder="القيمة" aria-label="القيمة"><select id="bs" aria-label="التقريب"><option value="1">تقريب لجنيه</option><option value="5" selected>تقريب لـ 5</option><option value="10">تقريب لـ 10</option></select><button class="pri" id="bp">مراجعة قبل الحفظ</button></div>`;
  $('#fq').oninput = () => { fq = $('#fq').value; rows(); }; $('#fs').onchange = () => { fs = $('#fs').value; rows(); };
  $('#imp').onchange = importFile; $('#nw').onclick = () => edit(null); $('#bp').onclick = preview;
  $('#all').onchange = e => { view().forEach(x => e.target.checked ? sel.add(x.id) : sel.delete(x.id)); rows(); };
  $('#bx').onclick = () => { sel.clear(); rows(); };
  $('#pt tbody').onclick = e => {
    const tr = e.target.closest('tr'); if (!tr) return; const id = tr.dataset.id;
    if (id && e.target.matches('.ed')) return edit(cat.find(x => x.id === id));
    const b = tr.querySelector('input'); if (e.target !== b) b.checked = !b.checked;
    if (id) { b.checked ? sel.add(id) : sel.delete(id); return count(); }
    view().filter(x => x.s === tr.dataset.sec).forEach(x => b.checked ? sel.add(x.id) : sel.delete(x.id)); rows();
  };
  rows();
}
const view = () => { const l = [...cat].sort((a, b) => a.o - b.o); return norm(fq) ? find(index(l), fq, fs) : l.filter(x => !fs || x.s === fs); };
function rows() {
  let last = null; const grouped = !norm(fq);
  $('#pt tbody').innerHTML = view().map(x => {
    const hd = grouped && x.s !== last ? `<tr class="sh" data-sec="${h(x.s)}"><td><input type="checkbox" aria-label="تحديد القسم"></td><th colspan="3">${h(x.s)}</th></tr>` : ''; last = x.s;
    const sub = [grouped ? '' : h(x.s), x.c ? `<span class="cp" style="--c:${color(x.s)}">كود <bdi>${h(x.c)}</bdi></span>` : '', x.off ? 'موقوفة' : ''].filter(Boolean).join(' · ');
    return `${hd}<tr data-id="${h(x.id)}" class="${x.off ? 'off' : ''}"><td><input type="checkbox" ${sel.has(x.id) ? 'checked' : ''} aria-label="تحديد"></td><td class="nm"><bdi>${h(label(x))}</bdi>${sub ? `<small>${sub}</small>` : ''}</td><td class="num">${fmt(P[x.p])}</td><td class="ac"><button class="sec ed">تعديل</button></td></tr>`;
  }).join(''); count();
}
function count() {
  const v = view(), on = v.length > 0 && v.every(x => sel.has(x.id));
  $('#cnt').textContent = `${sel.size} متحددة`; $('#bulk').hidden = !sel.size; $('#all').checked = on; $('#alt').textContent = v.length ? `تحديد الكل (${v.length})` : 'مفيش خدمة بالاسم ده';
  $$('#pt .sh').forEach(r => { r.querySelector('input').checked = v.filter(x => x.s === r.dataset.sec).every(x => sel.has(x.id)); });
}
function preview() {
  const kind = $('#bk').value, val = parseFloat($('#bv').value), step = +$('#bs').value, label = $('#bk').selectedOptions[0].text;
  if (!sel.size) return toast('علّم على الخدمات الأول', 1); if (!(val > 0)) return toast('اكتب القيمة', 1); if (kind === 'pct-' && val > 100) return toast('التخفيض مايزيدش عن 100%', 1);
  const g = {}; cat.filter(x => sel.has(x.id)).sort((a, b) => a.o - b.o).forEach(x => { (g[x.p] ||= []).push(x); });
  const L = Object.entries(g).map(([p, xs]) => ({ p, xs, old: P[p], nw: newPrice(P[p], kind, val, step), oth: [...new Set(cat.filter(c => c.p === p && !sel.has(c.id)).map(c => c.s))] }));
  const same = L.filter(l => l.nw === l.old).length, zero = L.filter(l => l.nw === 0).length;
  dlg(`<h2>${h(label)} ${h(val)}: ${L.length} سعر</h2><p class="hint">شيل العلامة من أي خدمة مش عاوز تغيرها.${same ? ` <b>${same} سعر مش هيتغير بسبب التقريب.</b>` : ''}${zero ? ` <b class="bad">${zero} سعر هيبقى صفر!</b>` : ''}</p><div class="scroll"><table><thead><tr><th></th><th>الخدمة</th><th>القديم</th><th>الجديد</th></tr></thead><tbody>${L.map((l, i) => `<tr><td><input type="checkbox" data-i="${i}" ${l.nw === l.old ? 'disabled' : 'checked'} aria-label="تغيير"></td><td><bdi>${h(l.xs[0].n)}</bdi><small>${h(l.xs.map(x => x.s).join('، '))}${l.oth.length ? `<br>السعر مشترك، هيتغير كمان في: ${h(l.oth.join('، '))}` : ''}</small></td><td class="num">${fmt(l.old)}</td><td class="num new">${fmt(l.nw)}</td></tr>`).join('')}</tbody></table></div>`, 'تأكيد وحفظ', async () => {
    const it = {}; $$('#dlg input[data-i]:checked').forEach(c => { const l = L[c.dataset.i]; it[l.p] = { old: l.old, new: l.nw }; }); const n = Object.keys(it).length;
    if (!n) return toast('مفيش حاجة متعلمة', 1), false;
    await B.apply(`${label} ${val} على ${n} سعر`, it); sel.clear(); cache.clear(); toast(`اتحفظ. ${n} سعر اتغير`); await prices();
  }, 1);
}
function edit(x) {
  const sh = x ? cat.filter(c => c.p === x.p && c.id !== x.id) : [];
  dlg(`<h2>${x ? 'تعديل خدمة' : 'خدمة جديدة'}</h2><label>الاسم<input id="en" value="${h(x?.n)}"></label><label>الكود<input id="ec" value="${h(x?.c)}"></label><label>القسم<input id="es" list="sl" value="${h(x?.s ?? fs)}"><datalist id="sl">${sections().map(s => `<option value="${h(s)}">`).join('')}</datalist></label><label>السعر<input id="ep" type="number" min="0" step="any" value="${x ? h(P[x.p]) : ''}"></label>${sh.length ? `<p class="hint">السعر مشترك مع: ${h(sh.map(c => c.s).join('، '))}</p>` : ''}${x ? `<label class="ck"><input type="checkbox" id="eo" ${x.off ? 'checked' : ''}> موقوفة (ماتظهرش في البحث)</label>` : ''}`, 'حفظ', async () => {
    const n = $('#en').value.trim(), c = $('#ec').value.trim(), s = $('#es').value.trim(), p = parseFloat($('#ep').value);
    if (!n || !s || !(p >= 0)) return toast('الاسم والقسم والسعر مطلوبين', 1), false;
    const id = x ? x.id : B.newId(), pid = x ? x.p : 'p' + id, old = x ? P[pid] : null, it = p !== old ? { [pid]: { ...(old != null ? { old } : {}), new: p } } : {};
    const off = x ? $('#eo').checked : false, o = x ? x.o : Math.max(0, ...cat.filter(k => k.s === s).map(k => k.o), ...(cat.some(k => k.s === s) ? [] : cat.map(k => k.o))) + 0.001;
    await B.apply((x ? 'تعديل: ' : 'إضافة: ') + n, it, { [id]: { n, c, s, p: pid, o, ...(off ? { off } : {}) } }); cache.clear(); toast('اتحفظ'); await prices();
  });
}
async function importFile(e) {
  let d; try { d = JSON.parse(await e.target.files[0].text()); if (!d.rename && (!d.catalog || !d.prices)) throw 0; } catch { return toast('الملف ده مش ملف اللايحة', 1); }
  e.target.value = '';
  if (d.rename) return rename(d.rename);
  const dup = Object.keys(d.catalog).filter(i => cat.some(x => x.id === i)).length + Object.keys(d.prices).filter(p => P[p] != null).length;
  if (dup) return toast('الملف ده دخل قبل كده. مفيش حاجة اتغيرت', 1);
  const n = Object.keys(d.catalog).length, it = {}; for (const p in d.prices) it[p] = { new: d.prices[p] };
  dlg(`<h2>إدخال اللايحة</h2><p>${n} خدمة في ${new Set(Object.values(d.catalog).map(x => x.s)).size} قسم: ${h([...new Set(Object.values(d.catalog).map(x => x.s))].slice(0, 4).join('، '))}.</p>${cat.length ? '<p class="hint">إضافة بس. الخدمات والأسعار الموجودة مش هتتغير.</p>' : ''}`, 'إدخال', async () => { await B.apply(`إدخال اللايحة: ${n} خدمة`, it, d.catalog); toast('اللايحة دخلت'); await prices(); });
}
// ملف تصليح أسماء: {rename: {id: [الاسم الحالي, الاسم الجديد]}}. بيغير الاسم بس، ولو الاسم اتعدل في السيستم بيسيبه
function rename(R) {
  const ok = v => Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'string' && n.trim()) && v[1].length <= 150;
  if (!Object.keys(R).length || !Object.values(R).every(ok)) return toast('ملف الأسماء مش سليم', 1);
  const todo = () => cat.filter(x => R[x.id]?.[0] === x.n && R[x.id][1] !== x.n), l = todo(), done = cat.filter(x => R[x.id]?.[1] === x.n).length, skip = Object.keys(R).length - l.length - done;
  if (!l.length) return toast(skip ? 'الأسماء في السيستم مختلفة عن الملف. مفيش حاجة اتغيرت' : 'الأسماء دي متصلحة قبل كده', skip ? 1 : 0);
  const short = n => { const p = parts({ n }); return p.en || p.ar; }, pairs = [...new Map(l.map(x => [parts(x).ar, [short(x.n), short(R[x.id][1])]])).values()];
  dlg(`<h2>تصليح ${pairs.length} اسم</h2><p>في ${l.length} خدمة. الأكواد والأسعار مش هتتغير.</p><table class="rn"><tbody>${pairs.map(p => `<tr><td><bdi>${h(p[0])}</bdi></td><td><b><bdi>${h(p[1])}</bdi></b></td></tr>`).join('')}</tbody></table>${skip ? `<p class="bad">${skip} خدمة اسمها مختلف عن الملف، وهتفضل زي ما هي.</p>` : ''}`, 'صلّح الأسماء', async () => {
    const up = Object.fromEntries(todo().map(({ id, ...x }) => [id, { ...x, n: R[id][1] }])), n = Object.keys(up).length; if (!n) return toast('مفيش أسماء محتاجة تصليح');
    await B.apply(`تصليح أسماء: ${n} خدمة`, {}, up); toast('الأسماء اتصلحت'); await prices();
  });
}
async function staff() {
  const l = await B.staff(); if (tab !== 'staff') return;
  $('#adminBody').innerHTML = `<div class="bar"><button class="pri" id="ns">موظف جديد</button></div><table><tbody>${l.map(s => `<tr class="${s.active ? '' : 'off'}"><td class="nm">${h(s.name)}<small><bdi>${h(s.user)}</bdi></small></td><td>${s.role === 'admin' ? 'أدمن' : s.print ? 'بحث وطباعة' : 'بحث بس'}${s.active ? '' : ' · موقوف'}</td><td class="sa">${s.id === me.uid ? 'إنت' : `${s.role === 'staff' && s.active ? `<button class="sec" data-p="${h(s.id)}">${s.print ? 'منع الطباعة' : 'سماح بالطباعة'}</button>` : ''}<button class="sec" data-id="${h(s.id)}">${s.active ? 'إيقاف' : 'تفعيل'}</button>`}</td></tr>`).join('')}</tbody></table><p class="hint">لو موظف نسي كلمة السر: أوقف حسابه القديم واعمله اسم مستخدم جديد.</p>`;
  $('#adminBody tbody').onclick = e => {
    const w = l.find(x => x.id === e.target.dataset.p), put = async v => { try { await B.setStaff(w.id, { name: w.name, user: w.user, role: w.role, active: w.active, print: v }); } catch { throw { code: 'rules' }; } toast(v ? 'اتسمحله بالطباعة' : 'الطباعة اتقفلت عنده'); await staff(); };
    if (w) return w.print ? busy(e.target, () => put(false)) : dlg(`<h2>سماح بالطباعة لـ ${h(w.name)}</h2><p>هيقدر يطبع اللايحة كلها أو أي قسم، ويحفظها PDF. اسمه هيتكتب تحت كل ورقة، والطباعة هتتسجل.</p>`, 'سماح', () => put(true));
    const s = l.find(x => x.id === e.target.dataset.id); if (!s) return; busy(e.target, async () => { await B.setStaff(s.id, { name: s.name, user: s.user, role: s.role, active: !s.active, ...(s.print ? { print: true } : {}) }); toast(s.active ? 'الحساب اتوقف' : 'الحساب اتفعّل'); await staff(); }); };
  $('#ns').onclick = () => dlg(`<h2>موظف جديد</h2><label>الاسم<input id="sn"></label><label>اسم المستخدم (إنجليزي)<input id="su" dir="ltr" autocomplete="off"></label><label>كلمة السر (8 حروف أو أكتر)<input id="sp" dir="ltr" autocomplete="off"></label><label>الصلاحية<select id="sr"><option value="staff">بحث بس</option><option value="admin">أدمن: يعدل الأسعار والموظفين</option></select></label>`, 'إضافة', async () => {
    const v = { name: $('#sn').value.trim(), user: $('#su').value.trim().toLowerCase(), pw: $('#sp').value, role: $('#sr').value };
    if (!v.name || !/^[a-z0-9._-]{3,}$/.test(v.user)) return toast('اكتب الاسم، واسم مستخدم إنجليزي 3 حروف أو أكتر', 1), false; if (v.pw.length < 8) return toast('كلمة السر لازم 8 حروف أو أكتر', 1), false;
    await B.addStaff(v); toast('الموظف اتضاف'); await staff();
  });
}
async function logTab() {
  const [c, l, s] = await Promise.all([B.changes(), B.logs(), B.staff()]); if (tab !== 'log') return; P = await B.allPrices(); names = Object.fromEntries(s.map(x => [x.id, x.name]));
  const nm = p => cat.find(x => x.p === p)?.n || p;
  $('#adminBody').innerHTML = `<h2>تغييرات الأسعار</h2>${c.length ? c.map((x, i) => { const it = Object.entries(x.items || {}), und = it.length && it.every(([, v]) => v.old != null); return `<details class="card"><summary><b>${h(x.note)}</b><small>${h(names[x.by] || '')} · ${h(when(x.at))}</small></summary>${it.length ? `<table><tbody>${it.map(([p, v]) => `<tr><td><bdi>${h(nm(p))}</bdi></td><td class="num">${fmt(v.old)}</td><td class="num new">${fmt(v.new)}</td></tr>`).join('')}</tbody></table>` : ''}${und ? `<button class="sec" data-u="${i}">رجّع الأسعار القديمة</button>` : ''}</details>`; }).join('') : '<p class="hint">مفيش تغييرات لسه</p>'}
  <h2>سجل الاستخدام <small>(آخر 300)</small></h2><table><tbody>${l.map(x => `<tr><td class="nm">${h(names[x.u] || x.u)}<small>${h(when(x.at))}</small></td><td>${x.t === 'login' ? 'دخول' : x.t === 'print' ? 'طباعة: ' + h(x.q) : 'بحث: ' + h(x.q)}</td></tr>`).join('')}</tbody></table>`;
  $$('#adminBody [data-u]').forEach(b => b.onclick = () => { const x = c[b.dataset.u], it = {}; let moved = 0; for (const [p, v] of Object.entries(x.items)) { if (P[p] !== v.new) moved++; if (P[p] !== v.old) it[p] = { old: P[p], new: v.old }; } const n = Object.keys(it).length; if (!n) return toast('الأسعار راجعة أصلًا'); dlg(`<h2>ترجيع ${n} سعر</h2><p>هيرجعوا للأسعار اللي قبل «${h(x.note)}».</p>${moved ? `<p class="bad">${moved} سعر منهم اتغير تاني بعدها، والترجيع هيلغي التغيير ده كمان.</p>` : ''}`, 'رجّع', async () => { await B.apply(`ترجيع: ${x.note}`.slice(0, 300), it); cache.clear(); toast(`رجع ${n} سعر`); await logTab(); }); });
}
/* الطباعة: للأدمن والموظف المسموحله */
let ps = '';
async function printTab() {
  const pr = await B.allPrices(); if (tab !== 'print') return; P = pr;
  $('#adminBody').innerHTML = `<div class="bar"><select id="ps" aria-label="اللايحة"><option value="">اللايحة كلها</option>${sections().map(s => `<option ${s === ps ? 'selected' : ''}>${h(s)}</option>`).join('')}</select>${B.demo ? '' : '<button class="pri" id="pp">طباعة أو حفظ PDF</button>'}</div><p class="hint">${B.demo ? 'دي معاينة. زرار الطباعة بيظهر في نسخة الموظفين، لأن Claude بيمنع الطباعة من جوه الصفحة.' : 'اختار ورق A4 ومن غير هوامش. كل طباعة بتتسجل في السجل.'}</p>`;
  const draw = async () => { ps = $('#ps').value; const f = `أسعار يوم ${new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })} · طباعة: ${me.name}`; $('#paper').style.setProperty('--z', 1); $('#paper').innerHTML = paper(cat, P, ps, f, h); await Promise.all(['700', '800'].map(w => document.fonts.load(w + ' 12px Taj', 'سعر 1a'))).catch(() => {}); fit($('#paper')); scale(); };
  $('#ps').onchange = draw; if (!B.demo) $('#pp').onclick = async () => { await printTab(); print(); }; await draw();
}
const scale = () => { const p = $('#paper'); p.style.setProperty('--z', Math.min(1, (document.documentElement.clientWidth - 20) / 794)); };
addEventListener('resize', scale);
addEventListener('beforeprint', () => { if (canPrint() && tab === 'print') B.log('print', ps || 'اللايحة كلها'); });
if (B.demo) $('#demo').hidden = false;
B.init(onUser).catch(() => { document.body.className = 'out'; $('#lerr').textContent = 'السيستم لسه مش متوصل بقاعدة البيانات (config.js)'; });
