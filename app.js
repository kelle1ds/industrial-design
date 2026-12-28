/* Industrial Design Studio. Text and tools live in content.js; this file draws and saves them. */
{
const { T, PH, DFM, ALWAYS, HAND, TOOLS, CHALLENGES, CITE, REFS, NOTE, PROMPTS, sample } = window.ID_CONTENT;
const $ = i => document.getElementById(i), PN = PH.map(h => h.t);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const find = (l, id) => l.find(x => x.id === id);
const LISTS = Object.keys(T).filter(k => T[k].f);

/* Shared helpers, also passed to the functions in content.js */
const u = {
  find, nice: s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '' },
  links: (l, ids) => (ids || []).map(i => find(l, i)).filter(Boolean),
  concepts: p => p.ideas.filter(x => x.stage === 'Concept'),
  latest: (p, id) => p.tests.map((t, i) => [t, i]).filter(a => a[0].req === id).sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1])[0]?.[0],
  opts: r => [...new Set(r.opts.split('\n').map(s => s.trim()).filter(Boolean))],
  mix: (p, m) => p.morph.map(r => { const v = p.combo[m + '|' + r.id]; return [r, u.opts(r).includes(v) ? v : ''] }),
  groups: p => [...DFM.filter(g => p.parts.some(x => x.process === g[1])), ...ALWAYS],
  ticked: (p, g) => g[2].filter((_, i) => p.ticks[g[0] + '-' + i]).length };
// Share of the highest possible total, so projects with different criteria can be compared.
const score = (p, c) => { const mx = p.crit.reduce((s, r) => s + 5 * r.weight, 0); return mx ? Math.round(p.crit.reduce((s, r) => s + (p.scores[r.id + '|' + c.id] || 0) * r.weight, 0) / mx * 100) : 0 };
const scored = (p, c) => p.crit.every(r => p.scores[r.id + '|' + c.id]);

/* ---------- Drawings. The sample can, in five drawing styles, and one drawing for each phase. ---------- */
const CAN = {
  A: { b: 'M72 62H128L137 126H63Z', s: 'M67 102C40 98 38 62 18 46L25 38C45 54 50 82 70 84Z', h: 'M127 66C170 52 178 108 135 112' },
  B: { b: 'M58 126C48 92 68 80 98 80H122C142 80 150 100 142 126Z', s: 'M59 112C34 104 32 66 12 50L19 42C42 58 46 88 66 90Z', h: 'M68 88C54 -4 146 -4 134 86' },
  C: { b: 'M72 34H112Q122 34 122 44V126H62V44Q62 34 72 34Z', s: 'M63 114C40 108 40 62 26 34L34 30C50 58 50 92 63 96Z', h: 'M80 52H104' },
  D: { b: 'M74 126C62 96 84 82 86 50H108C110 82 132 96 120 126Z', s: 'M88 58C70 40 48 34 22 42L21 34C52 24 82 28 98 50Z', h: '' } };
let sid = 0;
function canArt(v, st, bg) {
  const c = CAN[v] || CAN.B, id = 'g' + (++sid), ink = bg ? 'var(--fink)' : '#1b1a17', pap = bg || '#fffdf4';
  const tube = (w, a, b) => c.h ? `<path d="${c.h}" fill="none" stroke="${a}" stroke-width="${w}" stroke-linecap="round"/><path d="${c.h}" fill="none" stroke="${b}" stroke-width="${w - 3.4}" stroke-linecap="round"/>` : '';
  if (st === 'thumb') return `<g fill="none" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="${c.h}" stroke-width="3.4"/><path d="${c.b}" fill="${pap}"/><path d="${c.s}" fill="${pap}"/>${v === 'C' ? `<path d="${c.h}" stroke-width="7"/>` : v === 'D' ? '<path d="M88 74q9 6 18 0"/>' : ''}</g>`;
  if (st === 'foam' || st === 'render') { const f = st === 'foam', a = f ? '#9fd0ee' : '#e0604a', b = f ? '#5f9fca' : '#96281a';
    return `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2=".35"><stop stop-color="${a}"/><stop offset="${f ? '.62' : '.4'}" stop-color="${f ? '#8cc4e8' : '#c8452f'}"/>${f ? '<stop offset=".62" stop-color="#74b1da"/>' : ''}<stop offset="1" stop-color="${b}"/></linearGradient></defs><ellipse cx="108" cy="128" rx="${f ? 56 : 66}" ry="5" fill="#0003"/>${f ? tube(5, '#5b5a55', '#a9a79e') : tube(8.5, '#7d2418', '#a8382a')}<path d="${c.s}" fill="${f ? '#7db9e0' : '#b83c28'}"/><path d="${c.b}" fill="url(#${id})"/>${f ? `<path d="M84 126C78 104 86 90 98 81" fill="none" stroke="#5f9fca" stroke-width="1.6"/>` : `<path d="M69 116C64 98 76 88 96 86" fill="none" stroke="#f3a898" stroke-width="3" stroke-linecap="round" opacity=".8"/>`}` }
  if (st === 'blow') return `<g fill="${pap}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><g transform="translate(6 1) scale(.92 .74)">${tube(9, ink, pap)}</g><path transform="translate(-8 -2)" d="${c.s}"/><path transform="translate(6 6)" d="${c.b}"/></g><g stroke="#c8321c" stroke-width="1.4" stroke-dasharray="4 4" fill="none"><path d="M71 68V94M130 66V90M60 98L70 104"/></g><g fill="#c8321c"><circle cx="71" cy="80" r="2.2"/><circle cx="130" cy="78" r="2.2"/></g>`;
  return `<g stroke="#4d92c4" stroke-width="1" opacity=".75"><path d="M4 126H196M100 6V138M40 80H164" stroke-dasharray="6 4"/></g>${tube(9, ink, pap)}<g fill="${pap}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round"><path d="${c.s}"/><path d="${c.b}"/></g><g fill="none" stroke="${ink}" stroke-width="1" opacity=".55" transform="rotate(-1.2 100 90) translate(1 -1)"><path d="${c.b}"/><path d="${c.s}"/></g><g stroke="${ink}" stroke-width="1.1" opacity=".6"><path d="M118 122l14-24M112 122l16-28M124 122l10-17"/></g>`;
}
const svg = (inner, label, cls = '') => `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140" width="600" height="420" ${label ? `role="img" aria-label="${e(label)}"` : 'aria-hidden="true"'}>${inner}</svg>`;
function stage(i, cls) {
  const I = 'var(--fink)', R = '#c8321c', F = 'var(--field)', c = CAN.B, s = (d, w = 2.2, x = '') => `<path d="${d}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  return svg([
    () => s('M46 20H154V138H46Z') + s('M60 40H112M60 56H140M60 70H132M60 84H138') + `<path d="M58 104H108" stroke="${R}" stroke-width="4" stroke-linecap="round"/>` + s('M60 120H96'),
    () => canArt('A', 'thumb', F) + `<g stroke="${R}" stroke-width="2" fill="none"><path d="M150 62V126M145 62h10M145 126h10M63 134H137M63 130v8M137 130v8"/></g>` + s('M160 34a13 13 0 1 0 .1 0M170 56l12 14', 3),
    () => `<path d="${c.b}${c.s}" fill="none" stroke="${I}" stroke-width="2" stroke-dasharray="6 5"/><path d="${c.h}" fill="none" stroke="${I}" stroke-width="2" stroke-dasharray="6 5"/><g fill="${R}"><circle cx="100" cy="18" r="6"/><circle cx="16" cy="46" r="6"/><circle cx="100" cy="106" r="6"/></g>` + s('M108 18H176M106 106H176M22 42L34 26H56', 1.4),
    () => ['A', 'B', 'C', 'D'].map((v, n) => `<g transform="translate(${n % 2 * 100 + 4} ${(n > 1) * 66 + 6}) scale(.46)">${canArt(v, 'thumb', F)}</g>`).join('') + `<ellipse cx="149" cy="36" rx="46" ry="32" fill="none" stroke="${R}" stroke-width="3" transform="rotate(-6 149 36)"/>`,
    () => canArt('B', 'foam', F),
    () => canArt('B', 'blow', F),
    () => canArt('B', 'render', F)
  ][i](), '', cls);
}

/* ---------- Pictures. Kept in IndexedDB as small JPEGs; projects hold only their ids. ---------- */
const PIC = new Map(), DATA = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
let idb = null;
const store = (mode, fn) => new Promise((ok, no) => { if (!idb) return ok(); const t = idb.transaction('pics', mode), r = fn(t.objectStore('pics')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error) });
async function openPics() {
  try { idb = await new Promise((ok, no) => { const r = indexedDB.open('industrial-design-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error) }); await loadPics() } catch { idb = null } }
async function loadPics() { for (const x of await store('readonly', s => s.getAll()) || []) if (DATA.test(x.data)) PIC.set(x.id, x.data) }
async function keepPic(data, id = 'pic' + uid()) { PIC.set(id, data); try { await store('readwrite', s => s.put({ id, data, at: Date.now() })) } catch { toast('This browser is out of space for pictures. Download a backup now.') } if (!idb) $('warn').hidden = false; return id }
const used = o => new Set(o.projects.flatMap(p => LISTS.flatMap(k => p[k].map(x => x.pic))).filter(Boolean));
// Removes pictures nothing uses. Waits a day, so another tab's unsaved work is safe.
async function tidyPics() { try { const keep = used(db); for (const x of await store('readonly', s => s.getAll()) || []) if (!keep.has(x.id) && Date.now() - x.at > 864e5) await store('readwrite', s => s.delete(x.id)) } catch { } }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('That file could not be read as a picture. Try a JPEG or PNG.')); i.src = src });
async function toJpeg(src, max = 1200) { const i = await loadImg(src), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return { data: c.toDataURL('image/jpeg', .82), w: c.width, h: c.height } }
async function shrink(file) { const url = URL.createObjectURL(file); try { return (await toJpeg(url)).data } finally { URL.revokeObjectURL(url) } }
const drawn = id => /^svg:([ABCD]):(line|thumb|foam|render|blow)$/.exec(id || '');
function picture(id, alt) { const m = drawn(id); if (m) return svg('<rect width="200" height="140" fill="#fffdf4"/>' + canArt(m[1], m[2]), alt); const d = PIC.get(id); return d ? `<img src="${d}" alt="${e(alt)}">` : '' }
const picBtn = (id, alt) => { const x = picture(id, alt); return x && `<button class="pic" data-act="zoom" data-id="${e(id)}" data-t="${e(alt)}" aria-label="Enlarge picture: ${e(alt)}">${x}</button>` };

/* ---------- Data ---------- */
const KEY = 'industrial-design-studio-v1';
let db, tabs = {}, undo = [], stored = true, mixNow = 'A', prompt = 0;
function clean(o) {
  const s = v => typeof v === 'string' || typeof v === 'number' ? String(v) : '', a = v => Array.isArray(v) ? v.map(s).filter(Boolean) : [], ob = v => v && typeof v === 'object' ? v : {};
  const p = { id: s(o.id) || uid(), name: s(o.name) || 'Untitled project', team: a(o.team), sample: !!o.sample, given: !!o.given, chosen: s(o.chosen), why: s(o.why), brief: {}, axes: {}, scores: {}, combo: {}, ticks: {} };
  if (!p.team.length) p.team = ['Me'];
  for (const [k] of T.brief.form) p.brief[k] = s(ob(o.brief)[k]);
  for (const k of ['l', 'r', 'b', 't']) p.axes[k] = s(ob(o.axes)[k]);
  for (const k in ob(o.scores)) if ([1, 2, 3, 4, 5].includes(o.scores[k])) p.scores[k] = o.scores[k];
  for (const k in ob(o.combo)) p.combo[k] = s(o.combo[k]);
  for (const k in ob(o.ticks)) if (o.ticks[k]) p.ticks[k] = 1;
  for (const k of LISTS) p[k] = (Array.isArray(o[k]) ? o[k] : []).filter(x => x && typeof x === 'object').map(x => {
    const r = { id: s(x.id) || uid(), by: s(x.by) };
    for (const [f, , ty, op] of T[k].f) { r[f] = ty === 'refs' ? a(x[f]) : s(x[f]); if (ty === 'select' && !op.includes(r[f])) r[f] = op[0]; if (ty === 'phase' && !PN.includes(r[f])) r[f] = PN[0]; if (ty === 'color' && !/^#[0-9a-f]{6}$/i.test(r[f])) r[f] = '#888888' }
    if (k === 'ideas') r.votes = [...new Set(a(x.votes))];
    return r });
  return p }
function adopt(o) { if (!o || !Array.isArray(o.projects) || !o.projects.length) return false; db = { cur: String(o.cur || ''), me: String(o.me || ''), projects: o.projects.map(clean) }; return true }
const cur = () => find(db.projects, db.cur) || db.projects[0];
const me = () => { const t = cur().team; return t.includes(db.me) ? db.me : t[0] };
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); stored = true } catch { stored = false } $('warn').hidden = stored }
function change(fn, quiet) { undo.push(JSON.stringify(db)); if (undo.length > 40) undo.shift(); fn(cur()); save(); if (quiet) $('undo').disabled = false; else draw() }

/* ---------- Views ---------- */
const tick = on => `<svg viewBox="0 0 20 20" role="img" aria-label="${on ? 'Done' : 'Not done'}"><rect x="1.5" y="1.5" width="17" height="17" fill="${on ? '#1b1a17' : 'none'}" stroke="#1b1a17" stroke-width="2"/>${on ? '<path d="M5 10.5l3.4 3.4L15 6.5" fill="none" stroke="#fff" stroke-width="2.4"/>' : ''}</svg>`;
const goBtn = (k, txt, cls = '') => `<button id="go-${k}" class="${cls}" data-act="tool" data-k="${k}">${txt}</button>`;
const route = () => { const h = location.hash.slice(1); return PH.some(p => p.id === h) || ['toolbox', 'case-study'].includes(h) ? h : 'overview' };
const done = (h, p) => h.ck.map(c => !!c[2](p, u));
const table = (t, p, l) => `<div class="scroll"><table><thead><tr>${t.cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${l.map(x => `<tr>${t.row(x, p, u).map(c => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const sorted = (k, p) => T[k].sort ? [...p[k]].sort(T[k].sort) : p[k];

function home(p) {
  const nx = PH.flatMap(h => h.ck.map(c => [h, c])).find(([, c]) => !c[2](p, u));
  const start = `<section id="start"><div class="wrap"><div class="tool"><div><h2>Start your own project</h2><p>Bring your own idea or your instructor’s brief, or take one of these. Each starter fills in the brief and nothing else. The research is yours to do.</p></div><button id="pnew" class="go" data-act="pnew">Start a blank project</button>${p.sample ? '' : '<button id="psample" data-act="psample">See the worked example</button>'}</div>
  <div class="list">${CHALLENGES.map(([k, n, f, b]) => `<div class="card"><small>${f}</small><h3>${n}</h3><p>${b.problem}</p><div class="foot">${p.name === n ? 'Open now' : `<button id="ch-${k}" data-act="chal" data-w="${k}" aria-label="Start: ${n}">${db.projects.some(x => x.name === n) ? 'Continue' : 'Start'}</button>`}</div></div>`).join('')}</div></div></section>`;
  return `<div class="hero"><div class="wrap"><h1>${e(p.name)}</h1><p>${e(p.brief.problem) || 'Start with the brief: what is the problem, and who has it?'}</p>
  <div class="row">${nx ? `<button id="next" class="next" data-act="tool" data-k="${nx[1][1]}">Next in ${nx[0].t}: ${e(nx[1][0].charAt(0).toLowerCase() + nx[1][0].slice(1))}</button>` : '<a class="btn next" href="#case-study">Every step is done. Open the case study</a>'}${p.sample ? '<small>This is a worked example. Its people, numbers and quotes are made up. Change anything you like.</small>' : ''}</div>
  <div class="line">${PH.map((h, i) => { const d = done(h, p), k = d.filter(Boolean).length; return `<a class="st" href="#${h.id}">${stage(i)}<span><b>${h.t}</b><em>${h.q}</em><i><span class="dots">${d.map((_, j) => `<u class="${j < k ? 'on' : ''}"></u>`).join('')}</span>${k} of ${d.length} steps done</i></span></a>` }).join('')}</div></div></div>
  ${p.sample ? start : ''}
  <section><div class="wrap"><div class="tool"><div><h2>What you should have after each phase</h2><p>If you cannot put these on the table at a review, you are not ready to move on.</p></div></div><div class="scroll"><table><thead><tr><th scope="col">Phase</th><th scope="col">Bring to the review</th><th scope="col">Common tools</th></tr></thead><tbody>${PH.map(h => `<tr><th scope="row"><a href="#${h.id}">${h.t}</a></th><td>${h.out}</td><td>${TOOLS.filter(t => t[2].includes(h.id)).slice(0, 4).map(t => t[0]).join('; ')}</td></tr>`).join('')}</tbody></table></div></div></section>
  <section><div class="wrap"><div class="tool"><div><h2>Where you changed course</h2><p>The phases are drawn in a row, but real projects loop. Each time you go back, note what you learned.</p></div>${goBtn('loops', p.loops.length ? 'Open the list' : 'Record one')}</div>${p.loops.length ? `<div class="list">${p.loops.map(l => `<div class="card"><h3>${e(T.loops.h(l))}</h3><p>${e(l.learned)}</p>${l.change ? `<p><b>What changed:</b> ${e(l.change)}</p>` : ''}</div>`).join('')}</div>` : '<p class="soft">Nothing recorded yet.</p>'}</div></section>${p.sample ? '' : start}${refs('overview')}` }

const foot = (k, x, extra = '') => `<div class="foot">${extra}<span>${e(x.by)}</span><button id="ed-${e(x.id)}" class="text push" data-act="edit" data-k="${k}" data-id="${e(x.id)}" aria-label="Edit ${T[k].one}">Edit</button></div>`;
function note(k, x) { const s = k === 'crits' ? [x.from, 'after ' + x.phase].filter(Boolean).join(', ') : x.credit && 'From: ' + x.credit; return `<div class="note">${picBtn(x.pic, x.text)}<p>${e(x.text)}</p>${s ? `<small>${e(s)}</small>` : ''}${foot(k, x)}</div>` }
function card(k, x, p) {
  const t = T[k], g = t.tag?.(x), on = k === 'ideas' && x.votes.includes(me());
  return `<div class="card">${k === 'cmf' && !picture(x.pic, '') ? `<div class="swatch" style="background:${e(x.color)}"></div>` : picBtn(x.pic, t.h(x, p, u))}${g ? `<span class="tag ${g[1] || ''}">${e(k === 'ideas' && p.chosen === x.id ? 'Chosen concept' : g[0])}</span>` : ''}<h3>${e(t.h(x, p, u))}</h3><dl>${t.b(x, p, u).filter(b => b[1]).map(b => `<div><dt>${b[0]}</dt><dd>${e(b[1])}</dd></div>`).join('')}</dl>${foot(k, x, k === 'ideas' ? `<button id="vo-${e(x.id)}" data-act="vote" data-id="${e(x.id)}" aria-pressed="${on}" ${on ? 'style="border-color:var(--red)"' : ''}>${plural(x.votes.length, 'vote')}</button>` : '')}</div>` }
const head = t => `<div class="tool"><div><h2>${t.t}</h2><p>${t.d}</p></div>`;

const VIEW = {
  brief: p => head(T.brief) + `</div><div class="brief">${T.brief.form.map(([k, l, h]) => `<label for="br-${k}">${l}<small>${h}</small><textarea id="br-${k}" data-set="brief.${k}" maxlength="4000">${e(p.brief[k])}</textarea></label>`).join('')}</div>`,
  matrix(p) {
    const c = u.concepts(p), t = T.matrix;
    if (c.length < 2 || !p.crit.length) return head(t) + `</div><div class="empty"><h3>You need two concepts and a criterion first</h3><p>You have ${plural(c.length, 'concept')} and ${p.crit.length} criteria. Edit a sketch and set its stage to “Concept” to bring it here.</p>${goBtn('ideas', 'Open the sketch wall', 'go')} ${goBtn('crit', 'Open design criteria')}</div>`;
    return head(t) + `</div><details><summary>How to use this tool</summary><ol><li>Score across one row at a time, comparing the concepts with each other. 1 is poor, 3 is acceptable, 5 is excellent.</li><li>Score alone first, then compare with your team. The disagreements are the useful part.</li><li>If the winner feels wrong, ask which criterion is missing or has the wrong weight. Say so in your reason.</li></ol></details>
    <div class="scroll"><table class="grid"><thead><tr><th scope="col">Criterion</th>${c.map(x => `<th scope="col">${picture(x.pic, '')}${e(x.title)}</th>`).join('')}</tr></thead><tbody>${p.crit.map((r, i) => `<tr><th scope="row">${e(r.name)}<br><small>Weight ${r.weight}</small></th>${c.map((x, j) => `<td><select id="sc-${i}-${j}" data-cell="${e(r.id + '|' + x.id)}" aria-label="${e(x.title + ', ' + r.name)}"><option value="">–</option>${[1, 2, 3, 4, 5].map(n => `<option ${p.scores[r.id + '|' + x.id] === n ? 'selected' : ''}>${n}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Weighted score<br><small>Out of 100</small></th>${c.map(x => `<td>${score(p, x)}<div class="meter"><i style="width:${score(p, x)}%"></i></div>${scored(p, x) ? '' : '<small>Not finished</small>'}</td>`).join('')}</tr><tr><th scope="row">Your choice</th>${c.map(x => `<td><button id="co-${e(x.id)}" class="${p.chosen === x.id ? 'go' : ''}" data-act="choose" data-id="${e(x.id)}" aria-pressed="${p.chosen === x.id}">${p.chosen === x.id ? 'Chosen' : 'Choose'}</button></td>`).join('')}</tr></tfoot></table></div>
    <label for="why" style="display:block;max-width:680px;margin-top:20px"><b>Why did you choose it?</b><textarea id="why" data-set="why" maxlength="4000" placeholder="Explain it in a sentence or two, especially if it did not have the highest score.">${e(p.why)}</textarea></label>` },
  morph(p, l) {
    if (!l.length) return ''; const m = u.mix(p, mixNow), got = m.filter(x => x[1]);
    return `<div class="row seg"><b>Building mix</b>${['A', 'B', 'C'].map(x => `<button id="mx-${x}" data-act="mixnow" data-m="${x}" aria-pressed="${x === mixNow}">${x}</button>`).join('')}</div><div class="mix">${m.map(([r, v], i) => `<div><h3>${e(r.func)}</h3><div class="row seg">${u.opts(r).map((o, j) => `<button id="op-${i}-${j}" data-act="mix" data-id="${e(r.id)}" data-o="${e(o)}" aria-pressed="${o === v}">${e(o)}</button>`).join('')}</div><button id="ed-${e(r.id)}" class="text" data-act="edit" data-k="morph" data-id="${e(r.id)}" aria-label="Edit ${e(r.func)}">Edit</button></div>`).join('')}</div>
    <div class="prompt"><p>Mix ${mixNow}: ${got.length ? e(got.map(x => x[1]).join(' + ')) : 'pick one way from each row.'}</p><button id="tosketch" data-act="tosketch" ${got.length ? '' : 'disabled'}>Add it to the sketch wall</button></div>` },
  dfm: p => head(T.dfm) + '</div>' + (p.parts.some(x => DFM.some(g => g[1] === x.process)) ? '' : `<p style="margin-bottom:16px">Add parts and choose how each is made, and the right checklists open here. ${goBtn('parts', 'Open the parts list')}</p>`) + [...u.groups(p), ...DFM.filter(g => !u.groups(p).includes(g))].map(g => ticks(p, g, u.groups(p).includes(g))).join(''),
  hand: p => head(T.hand) + '</div>' + ticks(p, HAND[0], true) };
const ticks = (p, g, on) => `<details ${on ? 'open' : ''}><summary>${g[1]} <small>${on ? `${u.ticked(p, g)} of ${g[2].length} checked` : 'not used in your parts list'}</small></summary><ul class="ticks">${g[2].map((x, i) => `<li><label for="tk-${g[0]}-${i}"><input type="checkbox" id="tk-${g[0]}-${i}" data-tick="${g[0]}-${i}" ${p.ticks[g[0] + '-' + i] ? 'checked' : ''}><span>${x}</span></label></li>`).join('')}</ul></details>`;
function map(p) { const x = p.axes, ax = [['l', 'Left'], ['r', 'Right'], ['b', 'Bottom'], ['t', 'Top']];
  return `<div class="four">${ax.map(([k, l]) => `<label for="ax-${k}">${l} end of the map<input id="ax-${k}" data-set="axes.${k}" maxlength="40" value="${e(x[k])}" placeholder="${{ l: 'For example: Plain', r: 'For example: Playful', b: 'For example: Fixed', t: 'For example: Portable' }[k]}"></label>`).join('')}</div>
  <div class="map">${ax.map(([k]) => x[k] ? `<span class="${k}">${e(x[k])}</span>` : '').join('')}${p.market.filter(m => m.x && m.y).map(m => `<button class="${m.kind === 'Our direction' ? 'us' : ''}" style="left:${8 + (m.x - 1) / 9 * 84}%;top:${88 - (m.y - 1) / 9 * 78}%" data-act="edit" data-k="market" data-id="${e(m.id)}" aria-label="Edit ${e(m.name)}">${e(m.name)}</button>`).join('')}</div>` }

function toolView(k, p, ph) {
  if (['brief', 'matrix', 'dfm', 'hand'].includes(k)) return VIEW[k](p);
  const t = T[k], l = sorted(k, p), add = `<button id="add-${k}" class="go" data-act="add" data-k="${k}">Add ${/^[aeiou]/.test(t.one) ? 'an' : 'a'} ${t.one}</button>`;
  let body, pr = [...p.insights.map(n => n.hmw).filter(Boolean), ...PROMPTS];
  if (t.board) body = `<div class="board" style="--c:${ph.c}">${t.board.map((g, i) => `<div><h3>${g}</h3>${l.filter(x => x.group === g).map(x => note(k, x)).join('')}<button id="add-${k}-${i}" data-act="add" data-k="${k}" data-g="${g}">Add to ${g}</button></div>`).join('')}</div>`;
  else if (!l.length) body = `<div class="empty"><h3>Nothing here yet</h3><p>${t.how[0]}</p></div>`;
  else if (k === 'morph') body = VIEW.morph(p, l);
  else body = `<div class="list">${(k === 'ideas' ? [...l].sort((a, b) => (b.stage === 'Concept') - (a.stage === 'Concept')) : l).map(x => card(k, x, p)).join('')}</div>`;
  const sum = k === 'parts' && l.length ? `<p style="margin-bottom:16px;font-size:20px"><b>$${l.reduce((s, x) => s + x.cost * x.qty, 0).toFixed(2)} in parts</b>${l.some(x => x.cost === '') ? ` <span class="gap">${plural(l.filter(x => x.cost === '').length, 'part')} still without a cost</span>` : ''}</p>` : k === 'models' && l.length ? `<p style="margin-bottom:16px"><b>Spent on models so far: $${l.reduce((s, x) => s + (+x.cost || 0), 0).toFixed(2)}</b></p>` : '';
  return head(t) + (t.board ? '' : `<div class="row">${add}${k === 'plan' ? '<button id="sched" data-act="sched">Fill in from my dates</button>' : ''}</div>`) + `</div><details ${l.length ? '' : 'open'}><summary>How to use this tool</summary><ol>${t.how.map(h => `<li>${h}</li>`).join('')}</ol></details>${k === 'ideas' ? `<div class="prompt"><p>${e(pr[prompt % pr.length])}</p><button id="prompt" data-act="prompt">Another prompt</button></div>` : ''}${k === 'market' ? map(p) : ''}${sum}${body}` }

const kitList = l => `<div class="kit">${l.map(t => `<div><h3>${t[0]}</h3><p>${t[3]}</p><p class="soft">${t[4]}</p></div>`).join('')}</div>`;
function phase(h, p) {
  const k = h.tools.includes(tabs[h.id]) ? tabs[h.id] : h.tools[0], i = PH.indexOf(h), nx = PH[i + 1], d = done(h, p);
  return `<div class="head" style="--c:${h.c}"><div class="wrap">${stage(i, 'big')}<div><h1>${h.t}</h1><p>${h.d}</p><p><b>Bring to the review:</b> ${h.out.charAt(0).toLowerCase() + h.out.slice(1)}.</p></div><div><h3 style="margin-bottom:8px">Before you move on</h3><ul class="checks">${h.ck.map((c, j) => `<li>${tick(d[j])}<span>${c[0]}</span></li>`).join('')}</ul></div></div></div>
  <section><div class="wrap"><div class="tabs">${h.tools.map(t => `<button id="tab-${t}" data-act="tool" data-k="${t}" aria-pressed="${t === k}">${T[t].t}</button>`).join('')}</div>${toolView(k, p, h)}</div></section>
  <section class="noprint"><div class="wrap"><h2>What to use in this phase</h2>${kitList(TOOLS.filter(t => t[2].includes(h.id)))}</div></section>
  ${canSave ? `<section class="noprint"><div class="wrap"><div class="tool" style="margin:0"><div><h2>Download this phase</h2><p>A Word document with everything recorded in ${h.t}, pictures included.</p></div><button id="word" data-act="word" data-h="${h.id}">Download ${h.t} (Word)</button></div></div></section>` : ''}${refs(h.id)}
  <section class="noprint"><div class="wrap row steps">${i ? `<a href="#${PH[i - 1].id}">Back to ${PH[i - 1].t}</a>` : ''}<a class="push" href="#${nx ? nx.id : 'case-study'}"><b>${nx ? 'Continue to ' + nx.t : 'Open the case study'}</b></a></div></section>` }
const refs = k => `<section id="refs"><div class="wrap"><h2>References</h2><p class="soft" style="margin-top:6px">${k === 'overview' ? 'Where this process comes from. Each phase lists the sources for its own tools.' : 'Credit for the methods on this page, and good places to read more.'}</p><ul class="refs">${REFS[k].map(([w, c]) => `<li><b>${w}</b>${CITE[c][0].replace(/ & /g, ' &amp; ')}${CITE[c][1] ? ` <a href="${CITE[c][1]}" target="_blank" rel="noopener">Open the source</a>` : ''}</li>`).join('')}</ul>${NOTE[k] ? `<p class="soft" style="margin-top:14px">${NOTE[k]}</p>` : ''}</div></section>`;
const toolbox = () => `<section><div class="wrap"><h1>Toolbox</h1><p style="margin-top:12px">Common tools in industrial design and what each is good for. Nobody uses all of them. Check what your school already has before you pay for anything.</p></div></section>${['Study', 'Draw', 'Make', '3D software', 'Finish'].map(g => `<section><div class="wrap"><h2>${{ Study: 'Study people and products', Draw: 'Draw and collect', Make: 'Make by hand and machine', '3D software': '3D software', Finish: 'Finish and present' }[g]}</h2>${kitList(TOOLS.filter(t => t[1] === g))}</div></section>`).join('')}`;

/* ---------- Case study ---------- */
function caseStudy(p) {
  const pics = (l, cap) => { const x = l.filter(i => picture(i.pic, '')); return x.length ? `<div class="pics">${x.map(i => `<figure>${picture(i.pic, cap(i))}<figcaption>${e(cap(i))}</figcaption></figure>`).join('')}</div>` : '' };
  const ul = a => a.length ? `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="soft">Nothing recorded yet.</p>', tb = k => p[k].length ? table(T[k], p, sorted(k, p)) : '<p class="soft">Nothing recorded yet.</p>', c = u.concepts(p), ch = find(p.ideas, p.chosen);
  const final = p.boards.find(x => x.kind === 'Hero image' && picture(x.pic, ''));
  return `<h1>${e(p.name)}</h1><p style="margin-top:12px">${e(p.team.join(', '))}</p>${final ? `<div class="pics" style="grid-template-columns:minmax(0,1fr)"><figure>${picture(final.pic, p.name).replace('<svg', '<svg style="height:320px"').replace('<img', '<img style="height:auto;max-height:520px"')}</figure></div>` : ''}
  <h2>The brief</h2>${T.brief.form.filter(f => p.brief[f[0]]).map(f => `<p><b>${f[1]}</b> ${e(p.brief[f[0]])}</p>`).join('') || '<p class="soft">Nothing recorded yet.</p>'}
  <h2>What we learned</h2>${ul(p.people.map(x => `<b>${e(x.who)}.</b> ${x.quote ? '“' + e(x.quote) + '” ' : ''}${e(x.saw)}`))}<h3>Insights</h3>${ul(p.insights.map(x => e(T.insights.h(x)) + '.'))}<h3>Body and hand sizes</h3>${tb('body')}
  <h2>What a good answer had to do</h2>${tb('crit')}
  <h2>Exploring</h2><p>${plural(p.ideas.length, 'sketch').replace('sketchs', 'sketches')}, narrowed to ${plural(c.length, 'concept')}.</p>${pics(p.ideas, x => x.title)}
  <h2>Choosing</h2>${c.length && p.crit.length ? `<div class="scroll"><table><thead><tr><th>Concept</th><th>Weighted score, out of 100</th></tr></thead><tbody>${[...c].sort((a, b) => score(p, b) - score(p, a)).map(x => `<tr><td>${e(x.title)}</td><td>${score(p, x)}${scored(p, x) ? '' : ' (not finished)'}</td></tr>`).join('')}</tbody></table></div>` : ''}${ch ? `<p style="margin-top:12px"><b>We chose ${e(ch.title)}.</b> ${e(p.why)}</p>` : '<p class="soft">No concept chosen yet.</p>'}
  <h2>Making and testing</h2>${pics(sorted('models', p).slice().reverse(), x => x.name + (x.learned ? '. ' + x.learned : ''))}${tb('tests')}${p.loops.length ? `<h3>When we went back</h3>${ul(p.loops.map(l => `<b>${e(T.loops.h(l))}.</b> ${e(l.learned)} ${e(l.change)}`))}` : ''}
  <h2>Color, material and finish</h2>${p.cmf.length ? `<div class="chips">${p.cmf.map(x => `<div style="background:${e(x.color)};color:${parseInt(x.color.slice(1, 3), 16) * .3 + parseInt(x.color.slice(3, 5), 16) * .59 + parseInt(x.color.slice(5, 7), 16) * .11 > 140 ? '#1b1a17' : '#fff'}">${e(x.part)}</div>`).join('')}</div>` : ''}${tb('cmf')}
  <h2>Parts and making</h2>${tb('parts')}<h2>Presentation</h2>${ul(p.boards.map(b => `<b>${e(b.kind)}.</b> ${e(b.title)}`))}` }
const caseView = p => `<section class="noprint"><div class="wrap"><div class="tool" style="margin:0"><div><h2>Case study draft</h2><p>Built from what you recorded, in the order a portfolio reviewer expects. Cut it hard before you show it.</p></div><div class="row"><button id="copyr" class="go" data-act="copyr">Copy the text</button>${canSave ? '<button id="wordall" data-act="word">Download everything (Word)</button>' : ''}</div></div></div></section><section><div class="wrap"><article class="report" id="rep">${caseStudy(p)}</article></div></section>`;

function draw() {
  const p = cur(), r = route(), f = document.activeElement?.id; db.cur = p.id;
  $('projects').textContent = 'Projects: ' + p.name; $('undo').disabled = !undo.length;
  $('me').innerHTML = p.team.map(t => `<option ${t === me() ? 'selected' : ''}>${e(t)}</option>`).join('');
  const x = $('nav').scrollLeft; $('nav').innerHTML = [['overview', 'Overview'], ...PH.map(h => [h.id, h.t]), ['toolbox', 'Toolbox'], ['case-study', 'Case study']].map(n => `<a id="nav-${n[0]}" href="#${n[0]}" ${n[0] === r ? 'aria-current="page"' : ''}>${n[1]}</a>`).join(''); $('nav').scrollLeft = x;
  $('main').innerHTML = r === 'overview' ? home(p) : r === 'toolbox' ? toolbox() : r === 'case-study' ? caseView(p) : phase(PH.find(h => h.id === r), p);
  if (f && !dlg.open) $(f)?.focus({ preventScroll: true }) }
function open(k) { const h = PH.find(x => x.tools.includes(k)); tabs[h.id] = k; if (route() === h.id) draw(); else location.hash = h.id }

/* ---------- Dialogs ---------- */
const dlg = $('dlg'); let form = null, opener = '', busy = false;
function show(html, wide) { if (!dlg.open) opener = document.activeElement?.id || ''; dlg.className = wide ? 'wide' : ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0 }
dlg.addEventListener('close', () => { if (dlg.open) return; form = null; busy = false; document.body.append($('toast')); $(opener)?.focus({ preventScroll: true }) });
const label = (k, x) => T[k].h(x, cur(), u);
function field([k, l, ty = 'text', o, req], v, p) {
  const id = 'f-' + k, a = `id="${id}" name="${k}" ${req ? 'required' : ''}`, hint = typeof o === 'string' && !['ref', 'refs'].includes(ty) && o ? `<small>${o}</small>` : '', opt = (val, txt) => `<option value="${e(val)}" ${val === v ? 'selected' : ''}>${e(txt)}</option>`;
  if (ty === 'refs') { const l2 = p[o]; return `<fieldset><legend>${l}</legend>${l2.length ? l2.map((x, i) => `<label><input type="checkbox" id="${id}-${i}" name="${k}" value="${e(x.id)}" ${(v || []).includes(x.id) ? 'checked' : ''}><span>${e(label(o, x))}</span></label>`).join('') : `<p class="soft">Nothing to link yet. Add entries under ${T[o].t} first.</p>`}</fieldset>` }
  if (ty === 'pic') return `<div><label for="${id}-file">${l}<small>Choose a file or take a photo. You can also paste a screenshot.</small><input id="${id}-file" type="file" data-pic accept="image/jpeg,image/png,image/webp"></label><input type="hidden" id="f-pic" name="pic" value="${e(v)}"><div class="prev" id="prev">${picture(v, 'Current picture')}</div><button type="button" id="nopic" class="text" data-act="nopic" ${picture(v, '') ? '' : 'hidden'}>Remove the picture</button></div>`;
  let c;
  if (ty === 'area') c = `<textarea ${a} maxlength="4000">${e(v)}</textarea>`;
  else if (ty === 'select' || ty === 'phase') c = `<select ${a}>${(ty === 'phase' ? PN : k === 'weight' ? ['1', '2', '3', '4', '5'] : o).map(x => `<option ${x === (v || (ty === 'phase' ? '' : o[0])) ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  else if (ty === 'ref') { const l2 = k === 'idea' ? u.concepts(p) : p[o]; c = `<select ${a}>${opt('', l2.length ? 'Choose one' : 'Nothing to link yet')}${l2.map(x => opt(x.id, label(o, x))).join('')}</select>` }
  else if (ty === 'member') c = `<select ${a}>${opt('', 'Nobody yet')}${[...new Set([...p.team, ...(v ? [v] : [])])].map(x => opt(x, x)).join('')}</select>`;
  else if (ty === 'color') c = `<br><input ${a} type="color" value="${e(v || '#888888')}">`;
  else if (ty === 'ten' || ty === 'num') c = `<input ${a} type="number" min="1" ${ty === 'ten' ? 'max="10"' : ''} step="1" inputmode="numeric" value="${e(v || (ty === 'num' ? 1 : ''))}">`;
  else if (ty === 'money') c = `<input ${a} type="number" min="0" step="0.01" inputmode="decimal" value="${e(v)}">`;
  else c = `<input ${a} type="${ty}" maxlength="200" value="${e(v)}" autocomplete="off">`;
  return `<label for="${id}">${l}${hint}${c}</label>` }
const PF = [['name', 'Project name', 'text', '', 1], ['team', 'Team members', 'area', 'One name per line. First names are enough.', 1]];
const SF = [['from', 'Project starts', 'date', '', 1], ['to', 'Final review', 'date', '', 1]];
const fieldsOf = f => f.k ? T[f.k].f : f.sched ? SF : PF;
function openForm(f, v, msg) {
  const p = cur(), x = f.id && (f.k ? find(p[f.k], f.id) : find(db.projects, f.id)); if (f.id && !x) return;
  v = v || (x ? (f.k ? x : { ...x, team: x.team.join('\n') }) : { ...(f.k && T[f.k].f.some(a => a[0] === 'date') ? { date: day() } : {}), ...(f.sched ? { from: day(), to: day(98) } : {}), group: f.g, phase: f.k === 'loops' ? '' : PH.find(h => h.id === route())?.t });
  show(`<form id="form"><h2 id="dt">${f.k ? (x ? 'Edit ' : 'New ') + T[f.k].one : f.sched ? 'Fill in a schedule' : x ? 'Project details' : 'New project'}</h2>${f.sched ? '<p class="soft">Adds seven milestones, one for each phase, with more time where projects usually need it. You can edit them all afterward.</p>' : ''}${fieldsOf(f).map(a => field(a, v[a[0]], p)).join('')}<p id="ferr" class="gap" role="alert" ${msg ? '' : 'hidden'}>${e(msg)}</p><div class="row"><button class="go">${f.sched ? 'Add milestones' : 'Save'}</button><button type="button" data-act="close">Cancel</button>${x && f.k ? '<button type="button" class="text push" data-act="del">Delete</button>' : ''}</div></form>`); form = f }
function values() { const o = {}, d = new FormData($('form')); for (const [k, , ty] of fieldsOf(form)) o[k] = ty === 'refs' ? d.getAll(k) : String(d.get(k) ?? '').trim(); return o }
const SHARE = [['Brief agreed', 5], ['Research wall and product map', 15], ['Insights, criteria and mood board', 10], ['Sketch review with three or more concepts', 20], ['Models and tests of the chosen concept', 25], ['Final CAD, CMF sheet and parts list', 15], ['Boards, final model and files', 10]];
document.addEventListener('submit', ev => {
  ev.preventDefault(); if (ev.target.id !== 'form' || !form) return;
  const o = values(), f = form, fail = m => { $('ferr').textContent = m; $('ferr').hidden = false };
  if (busy) return fail('The picture is still loading. Try again in a moment.');
  const need = fieldsOf(f).find(a => a[4] && !o[a[0]]); if (need) return fail('Fill in “' + need[1] + '” to save.');
  if (f.k === 'loops' && PN.indexOf(o.from) <= PN.indexOf(o.to)) return fail('Choose an earlier phase to go back to.');
  if (f.k === 'morph' && u.opts(o).length < 2) return fail('List at least two ways, one per line.');
  if (f.sched) { const a = new Date(o.from + 'T12:00'), b = new Date(o.to + 'T12:00'), n = Math.round((b - a) / 864e5); if (!(n >= 14)) return fail('The final review needs to be at least two weeks after the start.');
    dlg.close(); return change(p => { let s = 0; SHARE.forEach(([t, w], i) => { s += w; const d = new Date(a); d.setDate(d.getDate() + Math.round(n * s / 100)); p.plan.push({ id: uid(), by: me(), title: t, phase: PN[i], due: iso(d), owner: '', status: 'To do' }) }) }) }
  if (!f.k) { o.team = [...new Set(o.team.split(/[\n,]/).map(s => s.trim()).filter(Boolean))]; if (!o.team.length) return fail('Add at least one team member.') }
  dlg.close();
  change(p => { if (f.k) { const x = f.id && find(p[f.k], f.id); if (x) Object.assign(x, o); else p[f.k].push({ id: uid(), by: me(), ...(f.k === 'ideas' ? { votes: [] } : {}), ...o }) }
    else if (f.id) Object.assign(find(db.projects, f.id), o); else addProject(clean({ ...o, id: uid() })) });
  if (!f.k && !f.id) { location.hash = 'overview'; scrollTo(0, 0) } });
function addProject(p) { db.projects.push(p); db.cur = p.id; tabs = {} }
async function takePic(file) { const f = form; if (!file || !$('f-pic')) return; busy = true; try { const data = await shrink(file); if (form !== f) return; const id = await keepPic(data); if (form !== f) return; $('f-pic').value = id; $('prev').innerHTML = picture(id, 'New picture'); $('nopic').hidden = false } catch (x) { if (form === f) { $('ferr').textContent = x.message; $('ferr').hidden = false } } finally { busy = false } }
document.addEventListener('paste', ev => { const f = [...ev.clipboardData?.files || []].find(x => x.type.startsWith('image/')); if (f && form && $('f-pic')) { ev.preventDefault(); takePic(f) } });
function projects() {
  show(`<div class="stackd"><h2 id="dt">Projects</h2><p class="soft">Saved only in this browser. Teammates cannot see them unless you send a backup file, which includes the pictures.</p><div>${db.projects.map((p, i) => `<div class="proj"><b>${e(p.name)}${p.id === cur().id ? ' <small>(open)</small>' : ''}</b>${p.id === cur().id ? `<button data-act="pedit" data-id="${e(p.id)}">Name and team</button>` : `<button data-act="popen" data-id="${e(p.id)}">Open</button>`}${db.projects.length > 1 ? `<button class="text" data-act="pdel" data-id="${e(p.id)}">Delete</button>` : ''}</div>`).join('')}</div>
  <div class="row"><button class="go" data-act="pnew">Start a blank project</button><button data-act="psample">Open the worked example</button></div><h3>Back up or move “${e(cur().name)}”</h3><div class="row">${canSave ? '<button data-act="psave">Download a backup</button>' : ''}<button data-act="pcopy">Copy backup text</button></div>
  <label for="file">Open a backup file<input id="file" type="file" accept=".json,application/json"></label><label for="paste">Or paste backup text<textarea id="paste"></textarea></label><p id="perr" class="gap" role="alert" hidden></p><div class="row"><button data-act="pimport">Open pasted text</button><button class="push" data-act="close">Close</button></div></div>`) }
const backup = p => { const pics = {}; for (const id of used({ projects: [p] })) if (PIC.has(id)) pics[id] = PIC.get(id); return JSON.stringify({ app: KEY, project: p, pics }) };
async function importText(s) {
  let o; try { o = JSON.parse(s) } catch { }
  if (o?.app !== KEY || !o.project) { $('perr').textContent = 'That is not a backup from this app. Check that you copied all of it.'; $('perr').hidden = false; return }
  dlg.close(); const p = clean({ ...o.project, id: uid() });
  for (const [id, d] of Object.entries(o.pics || {})) if (DATA.test(d)) { const n = await keepPic(d); for (const k of LISTS) for (const x of p[k]) if (x.pic === id) x.pic = n }
  change(() => addProject(p)); location.hash = 'overview'; toast('Opened as a separate project') }

/* ---------- Copy, download, toast ---------- */
let canSave = !window.claude, downloads = null, tt;
if (window.claude?.use) window.claude.use('downloads').then(d => { if (d) { downloads = d; canSave = true; if (db && !dlg.open && !/TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName)) draw() } }).catch(() => { });
const slug = p => p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
async function saveFile(filename, data, type) { try { const b = new Blob([data], { type }); if (downloads) await downloads.save({ filename, data: b }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) } } catch { toast('The file was not saved. Please try again.') } }
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied') } catch { toast('Copying was blocked. Select the text and copy it by hand.') } }
function toast(m, un) { clearTimeout(tt); const t = $('toast'); t.replaceChildren(m); if (un) { const b = document.createElement('button'); b.textContent = 'Undo'; b.dataset.act = 'undo'; t.append(b) } t.hidden = false; (dlg.open ? dlg : document.body).append(t); tt = setTimeout(() => t.hidden = true, 6000) }

/* ---------- Word documents. A .docx file is a zip of XML parts, written here without a library. ---------- */
const wx = s => e(String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, ''));
const wr = (t, f = '') => `<w:r>${f ? `<w:rPr>${f}</w:rPr>` : ''}${wx(t).split('\n').map((s, i) => `${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${s}</w:t>`).join('')}</w:r>`;
const wp = (c, st) => `<w:p>${st ? `<w:pPr><w:pStyle w:val="${st}"/></w:pPr>` : ''}${c}</w:p>`, wt = (t, st) => wp(wr(t), st), wl = (l, t) => wp(wr(l + (/[?…]$/.test(l) ? ' ' : ': '), '<w:b/>') + wr(t));
function zip(files) {
  const te = new TextEncoder(), out = [], dir = []; let at = 0, size = 0;
  const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++)c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0) } return ~c >>> 0 };
  const pack = (...v) => { const b = new Uint8Array(v.reduce((s, x) => s + x[1], 0)), d = new DataView(b.buffer); let o = 0; for (const [x, n] of v) { n === 4 ? d.setUint32(o, x, true) : d.setUint16(o, x, true); o += n } return b };
  for (const [name, body] of files) { const n = te.encode(name), b = typeof body === 'string' ? te.encode(body) : body, h = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [n.length, 2], [0, 2]]; out.push(pack([0x04034b50, 4], ...h), n, b); dir.push(pack([0x02014b50, 4], [20, 2], ...h, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), n); at += 30 + n.length + b.length }
  for (const d of dir) size += d.length;
  const all = [...out, ...dir, pack([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])], r = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of all) { r.set(x, o); o += x.length } return r }
async function docx(phases, p) {
  const media = [], seen = new Map(), W0 = 10080;
  const pic = async (id, alt, wide = 3.2) => { const s = picture(id, ''); if (!s) return ''; if (!seen.has(id)) { const m = drawn(id), j = await toJpeg(m ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s) : PIC.get(id)); media.push(Uint8Array.from(atob(j.data.split(',')[1]), c => c.charCodeAt(0))); seen.set(id, { n: media.length, w: j.w, h: j.h }) }
    const i = seen.get(id), k = Math.min(wide / i.w, 3 / i.h) * 914400, cx = Math.round(i.w * k), cy = Math.round(i.h * k), no = ++pn;
    return wp(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${no}" name="Picture ${no}" descr="${wx(alt)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${no}" name="Picture ${no}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${i.n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`) };
  let pn = 0;
  const tab = (cols, rows, c) => { const sum = cols.reduce((s, x) => s + x[1], 0), w = cols.map(x => Math.floor(x[1] / sum * W0)), cell = (t, i, h) => `<w:tc><w:tcPr><w:tcW w:w="${w[i]}" w:type="dxa"/>${h ? `<w:shd w:val="clear" w:color="auto" w:fill="${c.slice(1)}"/>` : ''}</w:tcPr>${wp(wr(t, h ? '<w:b/>' : ''))}</w:tc>`;
    return `<w:tbl><w:tblPr><w:tblStyle w:val="Grid"/><w:tblW w:w="${w.reduce((a, b) => a + b)}" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${w.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${cols.map((x, i) => cell(x[0], i, 1)).join('')}</w:tr>${rows.map(r => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((x, i) => cell(x, i)).join('')}</w:tr>`).join('')}</w:tbl>${wt('')}` };
  const list = g => wt(g[1], 'Heading3') + g[2].map((x, i) => wt((p.ticks[g[0] + '-' + i] ? '☑ ' : '☐ ') + x)).join('');
  let body = '';
  for (const h of phases) {
    body += wt(h.t, 'Heading1');
    for (const k of h.tools) { const t = T[k], l = t.f ? sorted(k, p) : []; body += wt(t.t, 'Heading2');
      if (k === 'brief') { body += t.form.map(f => wl(f[1], p.brief[f[0]] || 'Not written yet')).join(''); continue }
      if (k === 'dfm') { body += u.groups(p).map(list).join(''); continue }
      if (k === 'hand') { body += list(HAND[0]); continue }
      if (k === 'matrix') { const c = u.concepts(p), ch = find(p.ideas, p.chosen); body += c.length && p.crit.length ? tab([['Criterion', 2.4], ['Weight', .8], ...c.map(x => [x.title, Math.max(1, 6 / c.length)])], [...p.crit.map(r => [r.name, r.weight, ...c.map(x => p.scores[r.id + '|' + x.id] || '')]), ['Weighted score, out of 100', '', ...c.map(x => score(p, x) + (scored(p, x) ? '' : ' (not finished)'))]], h.c) + (ch ? wl('Chosen', ch.title + '. ' + p.why) : wt('No concept chosen yet.')) : wt('Needs at least one concept and one criterion.'); continue }
      if (!l.length) { body += wt('Nothing recorded yet.'); continue }
      if (t.board) { for (const g of t.board) { body += wt(g, 'Heading3'); const q = l.filter(x => x.group === g); if (!q.length) body += wt('Nothing recorded yet.'); for (const x of q) body += wt('• ' + x.text + (x.credit ? ' (From: ' + x.credit + ')' : x.from ? ' (' + x.from + ')' : '')) + await pic(x.pic, x.text, 2) } continue }
      if (t.cols) { body += tab(t.cols, l.map(x => t.row(x, p, u)), h.c); for (const x of l) body += await pic(x.pic, t.h(x, p, u)); if (k === 'parts') body += wl('Total cost of parts', '$' + l.reduce((s, x) => s + x.cost * x.qty, 0).toFixed(2) + (l.some(x => x.cost === '') ? ' (some parts have no cost yet)' : '')); continue }
      if (k === 'market' && Object.values(p.axes).some(Boolean)) body += wt(`Map scales: ${p.axes.l || 'left'} to ${p.axes.r || 'right'}, and ${p.axes.b || 'bottom'} to ${p.axes.t || 'top'}, each from 1 to 10.`);
      for (const x of l) body += wt(t.h(x, p, u), 'Heading3') + await pic(x.pic, t.h(x, p, u)) + t.b(x, p, u).filter(b => b[1]).map(b => wl(...b)).join('') + (k === 'market' ? wl('Position', x.x + ' across, ' + x.y + ' up') : '');
      if (k === 'morph') for (const m of ['A', 'B', 'C']) { const g = u.mix(p, m).filter(x => x[1]); if (g.length) body += wl('Mix ' + m, g.map(x => x[1]).join(' + ')) } } }
  const cites = [...new Set(phases.flatMap(h => REFS[h.id].map(r => r[1])))].sort((a, b) => CITE[a][0].localeCompare(CITE[b][0])).map(c => wp(CITE[c][0].split(/<\/?i>/).map((s, i) => s && wr(s, i % 2 ? '<w:i/>' : '')).join('') + (CITE[c][1] ? wr(' ' + CITE[c][1]) : ''))).join('');
  const O = 'http://schemas.openxmlformats.org/', NS = `xmlns:w="${O}wordprocessingml/2006/main" xmlns:r="${O}officeDocument/2006/relationships" xmlns:wp="${O}drawingml/2006/wordprocessingDrawing"`, X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = O + 'officeDocument/2006/relationships/', CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const st = (id, name, sz, before, lv) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="80"/>${lv >= 0 ? `<w:outlineLvl w:val="${lv}"/>` : ''}</w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr></w:style>`;
  return zip([
    ['[Content_Types].xml', X + `<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${CT}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}styles+xml"/></Types>`],
    ['_rels/.rels', X + `<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="rId1" Type="${R}officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/_rels/document.xml.rels', X + `<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="rId1" Type="${R}styles" Target="styles.xml"/>${media.map((_, i) => `<Relationship Id="img${i + 1}" Type="${R}image" Target="media/image${i + 1}.jpeg"/>`).join('')}</Relationships>`],
    ['word/styles.xml', X + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>${st('Title', 'Title', 48, 0, -1)}${st('Heading1', 'heading 1', 36, 400, 0)}${st('Heading2', 'heading 2', 28, 260, 1)}${st('Heading3', 'heading 3', 23, 160, 2)}<w:style w:type="table" w:styleId="Grid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="20"/></w:rPr><w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(x => `<w:${x} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join('')}</w:tblBorders></w:tblPr></w:style></w:styles>`],
    ['word/document.xml', X + `<w:document ${NS}><w:body>${wt(p.name, 'Title')}${wl('Team', p.team.join(', '))}${wl('Downloaded', u.nice(day()))}${p.sample ? wt('This is a worked example. Its people, numbers and quotes are made up.') : ''}${body}${wt('References for the methods', 'Heading1')}${cites}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="540" w:footer="540" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ...media.map((m, i) => ['word/media/image' + (i + 1) + '.jpeg', m])]) }

/* ---------- Events ---------- */
const goHome = () => { location.hash = 'overview'; scrollTo(0, 0) };
const ACT = {
  tool: d => open(d.k), add: d => openForm({ k: d.k, g: d.g }), edit: d => openForm({ k: d.k, id: d.id }), close: () => dlg.close(), sched: () => openForm({ sched: 1 }),
  del() { const f = form; dlg.close(); change(p => { p[f.k] = p[f.k].filter(x => x.id !== f.id) }); toast('Deleted', 1) },
  nopic() { $('f-pic').value = ''; $('prev').innerHTML = ''; $('nopic').hidden = true },
  zoom: d => show(`<div class="stackd">${picture(d.id, d.t)}<h2 id="dt" style="font-size:20px">${e(d.t)}</h2><div><button data-act="close" autofocus>Close</button></div></div>`, 1),
  vote: d => change(p => { const x = find(p.ideas, d.id), m = me(); x.votes = x.votes.includes(m) ? x.votes.filter(v => v !== m) : [...x.votes, m] }),
  choose: d => change(p => { p.chosen = p.chosen === d.id ? '' : d.id }), prompt() { prompt++; draw() },
  mixnow(d) { mixNow = d.m; draw() }, mix: d => change(p => { const k = mixNow + '|' + d.id; p.combo[k] === d.o ? delete p.combo[k] : p.combo[k] = d.o }),
  tosketch() { const t = u.mix(cur(), mixNow).filter(x => x[1]).map(x => x[0].func + ': ' + x[1]).join('\n'); change(p => p.ideas.push(clean({ ideas: [{ title: 'Mix ' + mixNow, text: t, by: me(), kind: 'Thumbnail' }] }).ideas[0])); toast('Added. Now draw it.') },
  undo() { if (!undo.length) return; adopt(JSON.parse(undo.pop())); save(); $('toast').hidden = true; draw() },
  projects, pnew: () => openForm({}), pedit: d => openForm({ id: d.id }),
  popen(d) { dlg.close(); db.cur = d.id; tabs = {}; save(); draw(); goHome() },
  pdel(d) { dlg.close(); change(() => { db.projects = db.projects.filter(p => p.id !== d.id) }); toast('Project deleted', 1) },
  psample() { const x = db.projects.find(p => p.sample); if (x) return ACT.popen({ id: x.id }); dlg.close(); change(() => addProject(clean(sample(day)))); goHome() },
  chal(d) { const [, name, , brief] = CHALLENGES.find(x => x[0] === d.w), x = db.projects.find(p => p.name === name); if (x) return ACT.popen({ id: x.id }); change(() => addProject(clean({ name, brief, given: true }))); goHome(); toast('Started. Add your team under Projects.') },
  psave: () => saveFile(slug(cur()) + '.json', backup(cur()), 'application/json'), pcopy: () => copy(backup(cur())), pimport: () => importText($('paste').value),
  copyr: () => copy($('rep').innerText),
  async word(d, b) { const p = cur(), h = PH.find(x => x.id === d.h); b.disabled = true; try { const f = await docx(h ? [h] : PH, p); await saveFile(slug(p) + '-' + (h ? h.id : 'project') + '.docx', f, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') } catch (x) { toast('The Word file could not be made. ' + x.message) } finally { b.disabled = false } } };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (b) ACT[b.dataset.act]?.(b.dataset, b) });
document.addEventListener('change', ev => { const t = ev.target, s = t.dataset;
  if (t.id === 'me') { db.me = t.value; save(); draw() }
  else if (t.id === 'file' && t.files[0]) t.files[0].text().then(importText);
  else if ('pic' in s) takePic(t.files[0]);
  else if (s.cell) change(p => { t.value === '' ? delete p.scores[s.cell] : p.scores[s.cell] = +t.value });
  else if (s.tick) change(p => { t.checked ? p.ticks[s.tick] = 1 : delete p.ticks[s.tick] });
  // Redrawing here would swallow the click that ended the typing, so only the parts that depend on the text are refreshed.
  else if (s.set) { change(p => { const [a, b] = s.set.split('.'); b ? p[a][b] = t.value : p[a] = t.value }, 1); const p = cur(), h = PH.find(x => x.id === route()); if (h) { const m = document.querySelector('.checks'); if (m) m.innerHTML = h.ck.map((c, j) => `<li>${tick(done(h, p)[j])}<span>${c[0]}</span></li>`).join('') } if (s.set.startsWith('axes')) document.querySelector('.map').outerHTML = map(p).slice(map(p).indexOf('<div class="map">')) } });
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); draw(); scrollTo(0, 0); $('nav-' + route())?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('main').focus({ preventScroll: true }) });
addEventListener('storage', async ev => { if (ev.key === KEY && ev.newValue) { try { const o = JSON.parse(ev.newValue); await loadPics(); if (adopt(o)) { undo = []; if (!dlg.open) draw() } } catch { } } });

async function start(s) {
  await openPics();
  let ok = false; try { ok = adopt(JSON.parse(localStorage.getItem(KEY))) } catch { }
  if (!ok) ok = adopt(s?.db);
  if (!ok) { const p = clean(sample(day)); db = { cur: p.id, me: 'Imani', projects: [p] } }
  tabs = s?.tabs || {}; save(); draw(); $('nav-' + route())?.scrollIntoView({ block: 'nearest', inline: 'center' }); tidyPics();
  if (s?.form) openForm(s.form, s.draft) }
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ db, tabs, form, draft: form && $('form') ? values() : null }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
