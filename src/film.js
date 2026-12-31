import { parts, norm } from './search.js';
// مناطق الأشعة: الاسم، لون الكارت، اللون المضيء على الفيلم، والكلمات اللي بتحددها
const X = [
  ['الرأس والوجه', '#1b7a1b', '#74e274', /skull|nasoph|p\.?n\.?s|adenoid|nasal|facial|mandib|jaw/],
  ['العمود الفقري', '#bf420c', '#ff9a52', /cervical|dorsal|lumb|sacr/],
  ['الصدر والبطن', '#00796b', '#35e0c0', /chest|abdom|rib|sternum|clavic|scapul/],
  ['الحوض', '#5d4037', '#e3b39d', /pelvi|hip/],
  ['الطرف العلوي', '#1f4fa8', '#7db2ff', /hand|wrist|forearm|elbow|humer|shoulder/],
  ['الطرف السفلي', '#ad1457', '#ff7fb8', /foot|calcan|ankle|tibia|knee|femur|lower limb/],
  ['أخرى', '#37474f', '#b3c6d1', /./],
];
const U = [['الموجات الصوتية', '#1f4fa8', '#7db2ff'], ['الدوبلر', '#7b1690', '#de9bf5'], ['سحب العينات', '#ad1457', '#ff7fb8']];
export const isX = s => s === 'الأشعة العادية', isU = s => s === 'الأشعة التليفزيونية';
export const regions = s => isX(s) ? X : isU(s) ? U : [];
export function region(x) {
  if (isX(x.s)) { const e = parts(x).en.toLowerCase(), i = X.findIndex(r => r[3].test(e)); return i < 0 ? X.length - 1 : i; }
  const n = norm(x.n); return n.startsWith('سحب') ? 2 : n.startsWith('دوبلر') ? 1 : 0;
}
// «آشعه عاديه على» صغيرة، واسم العضو كبير. الاسم نفسه مابيتغيرش
export const split = ar => { const m = ar.match(/^(آشعه عاديه على|موجات صوتيه على|موجات صوتيه|دوبلر على|سحب عينه من)\s+(.+)$/); return m ? [m[1], m[2]] : ['', ar]; };

/* الهيكل العظمي: نص واحد بيتعكس */
const st = (d, w, o = .85) => `<path d="${d}" stroke-width="${w}" opacity="${o}"/>`;
const bone = (x1, y1, x2, y2, w) => { const d = `M${x1} ${y1}L${x2} ${y2}`; return st(d, w, .8) + `<path class="in" d="${d}" stroke-width="${w * .36}"/>` + [[x1, y1], [x2, y2]].map(([x, y]) => `<circle class="f" cx="${x}" cy="${y}" r="${w * .78}"/>`).join(''); };
const both = s => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;
const vert = () => { let s = '', y = 77; for (let i = 0; i < 24; i++) { const h = i < 7 ? 2.6 : i < 19 ? 5.2 : 7, w = i < 7 ? 9 : i < 19 ? 10 + (i - 7) * .35 : 16 + (i - 19) * .6; s += `<rect class="f" x="${100 - w / 2}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="1.5"/><path d="M${100 - w / 2 - 4} ${(y + h / 2).toFixed(1)}h${w + 8}" stroke-width="1.3" opacity=".5"/>`; y += h + (i < 7 ? 1 : 1.7); } return s + `<path class="f" d="M89 ${y.toFixed(0)}h22l-7 24q-4 5-8 0z"/>`; };
const ribs = () => [19, 27, 32, 35, 37, 38, 38, 36, 32, 25].map((w, i) => { const y = 107 + i * 7.6; return st(`M105 ${y}C${105 + w * .7} ${y - 7} ${105 + w * 1.1} ${y + 3} ${105 + w} ${y + 17}`, 3, .75) + (i < 8 ? st(`M${105 + w} ${y + 17}C${105 + w * .8} ${y + 27} ${105 + w * .4} ${y + 24} 105 ${Math.min(y + 13, 168)}`, 2.2, .34) : ''); }).join('');
const hand = () => [[163, 270, 160, 288, 158, 304], [166, 271, 165, 291, 164, 312], [169, 271, 170, 291, 171, 313], [172, 270, 175, 289, 177, 309], [161, 267, 153, 277, 149, 288]].map(a => st(`M${a[0]} ${a[1]}L${a[2]} ${a[3]}`, 2.6) + st(`M${a[2] + (a[4] - a[2]) * .14} ${a[3] + (a[5] - a[3]) * .14}L${a[2] + (a[4] - a[2]) * .5} ${a[3] + (a[5] - a[3]) * .5}`, 2.2) + st(`M${a[2] + (a[4] - a[2]) * .66} ${a[3] + (a[5] - a[3]) * .66}L${a[4]} ${a[5]}`, 2, .7)).join('');
const foot = () => '<path class="f" d="M118 440q8-4 13 1l2 9q-7 4-14 0z"/>' + [0, 1, 2, 3, 4].map(i => st(`M${120 + i * 3} 452L${120 + i * 5.2} ${464 - i * .8}`, 2.4) + st(`M${120.4 + i * 5.5} ${467 - i * .9}L${120.8 + i * 6} ${472 - i * 1.2}`, 2, .7)).join('');
const G = [
  () => '<path class="f" d="M100 8c15 0 23 11 23 25 0 8-3 12-5 16l-1 8c-3 9-8 15-17 15s-14-6-17-15l-1-8c-2-4-5-8-5-16C77 19 85 8 100 8z"/><path class="k" d="M84 37q7-6 13 0-1 8-7 8-6-1-6-8zM116 37q-7-6-13 0 1 8 7 8 6-1 6-8zM100 45l-4 8h8z"/><path class="in" d="M89 60h22M92 57.500v5M96 57.500v5M100 57.500v5M104 57.500v5M108 57.500v5" stroke-width="1.2"/>',
  vert,
  () => both(ribs() + st('M105 105Q122 96 143 103', 4) + '<path class="f" opacity=".45" d="M127 109l18-3-6 45z"/>') + '<path class="f" d="M95 107h10l-2 44-3 12-3-12z"/>',
  () => both('<path class="f" d="M112 233c10-13 30-11 31 4 1 11-9 14-13 21 3 7 1 13-4 15l-8 10q-8 5-17 3v-8l8-5c3-6-1-12 3-19z"/><ellipse class="k" cx="116" cy="273" rx="4" ry="5.5"/>'),
  () => both(bone(149, 112, 156, 186, 6.5) + bone(154, 197, 162, 260, 3.6) + bone(160, 196, 170, 259, 3.6) + '<circle class="f" cx="163" cy="266" r="2.2"/><circle class="f" cx="168" cy="266" r="2.2"/>' + hand()),
  () => both(st('M133 262L141 271', 6) + '<circle class="f" cx="132" cy="261" r="5.5"/>' + bone(141, 272, 128, 352, 7.5) + '<circle class="f" cx="127" cy="361" r="4.5"/>' + bone(126, 371, 124, 434, 6.4) + bone(134, 373, 130, 435, 2.8) + foot()),
];
const HIT = ['M70 2h60v72H70z', 'M88 74h24v184H88z', 'M56 92h88v98H56z', 'M54 222h92v66H54z', 'M20 104h34v216H20zM146 104h34v216h-34z', 'M50 290h100v186H50z'];
const skeleton = r => `<svg class="sk" viewBox="16 0 168 480" aria-hidden="true">${[2, 0, 1, 3, 4, 5].map(i => `<g class="rg${r === i ? ' on' : r === '' ? '' : ' dim'}" data-r="${i}" style="--g:${X[i][2]}"><path class="hit" d="${HIT[i]}"/>${G[i]()}</g>`).join('')}</svg>`;
const fan = () => { let s = ''; for (let i = 0; i < 26; i++) { const r = 24 + i * 6.4, a = .74, x = Math.sin(a) * r, y = Math.cos(a) * r; s += `<path d="M${(150 - x).toFixed(1)} ${(y - 6).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 ${(150 + x).toFixed(1)} ${(y - 6).toFixed(1)}" stroke-width="5.2" opacity="${(.12 + ((i * 7) % 11) / 26).toFixed(2)}" stroke-dasharray="${3 + (i * 5) % 9} ${1 + i % 3} ${7 + (i * 3) % 13} ${2 + (i * 2) % 4}"/>`; } return `<svg class="fn" viewBox="28 4 244 182" aria-hidden="true">${s}<path class="k" d="M112 92c12-20 44-22 60-8 14 13 8 38-14 44-26 7-58-12-46-36z"/><path d="M128 104c10-10 30-8 34 2 3 9-10 14-19 11" stroke-width="5" opacity=".7"/></svg>`; };
export function film(s, r, count, h) {
  const L = regions(s), all = L.reduce((a, _, i) => a + count(i), 0);
  return `<div class="ft"><h2>${h(s)}</h2><span>${all} خدمة</span></div>${isX(s) ? skeleton(r) : fan()}<b class="beam" aria-hidden="true"></b><div class="fr"><button data-r="" class="${r === '' ? 'on' : ''}" style="--g:#fff"><span>الكل</span><i>${all}</i></button>${L.map((g, i) => count(i) ? `<button data-r="${i}" class="${r === i ? 'on' : ''}" style="--g:${g[2]}"><span>${g[0]}</span><i>${count(i)}</i></button>` : '').join('')}</div>`;
}
