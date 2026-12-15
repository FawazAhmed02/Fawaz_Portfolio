const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- scroll-spy for the sidebar ---------- */
const links = $$('.toc a');
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => {
    const on = a.hash === '#' + e.target.id; a.classList.toggle('on', on);
    if (on && a.parentNode.scrollWidth > a.parentNode.clientWidth) a.parentNode.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' });
  });
}), { rootMargin: '-35% 0px -60% 0px' });
$$('.sec').forEach(s => spy.observe(s));

/* ---------- experience accordion ---------- */
$$('.job-head').forEach(b => b.addEventListener('click', () => {
  const job = b.closest('.job'), open = job.classList.toggle('open');
  b.setAttribute('aria-expanded', open);
}));

/* ---------- latency mini demo ---------- */
const lat = $('#lat'), fill = $('#latFill'), num = $('#latNum');
function setLat(v) {
  const to = v === 'after' ? 400 : 1100;
  fill.style.width = (to / 1100 * 100) + '%';
  lat.classList.toggle('fast', v === 'after');
  $$('.seg button', lat).forEach(b => b.classList.toggle('on', b.dataset.v === v));
  count(num, to, n => n + ' ms', 800);
}
$$('.seg button', lat).forEach(b => b.addEventListener('click', () => setLat(b.dataset.v)));
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(() => setLat('after'), 700); } }, { threshold: .6 }).observe(lat);

function count(el, to, fmt, ms) {
  clearInterval(el._t);
  const from = parseInt(el.textContent) || 0, t0 = Date.now();
  if (calm) { el.textContent = fmt(to); return; }
  el._t = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e));
    if (k >= 1) clearInterval(el._t);
  }, 30);
}

/* ---------- impact numbers count up once ---------- */
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return; o.disconnect();
  $$('[data-to]').forEach(n => count(n, +n.dataset.to, v => v, 1100));
}, { threshold: .5 }).observe($('#nums'));

/* ---------- skill filter: skills, tags and the palette all drive it ---------- */
const leaves = $$('.bul > li[data-tags], .card[data-tags], .list li[data-tags]');
const jobs = $$('.job');
const has = (el, t) => el.dataset.tags.split(' ').includes(t);
const counts = {};
$$('.chip').forEach(c => {
  const n = leaves.filter(l => has(l, c.dataset.tag)).length;
  counts[c.dataset.tag] = n;
  if (n) c.insertAdjacentHTML('beforeend', `<sup>${n}</sup>`); else c.classList.add('zero');
});
const bar = $('#fbar'), msg = $('#fmsg');
let active = null, wasOpen = null;

function filter(tag, scroll) {
  if (tag === active) tag = null;
  if (tag && !counts[tag] && !$(`.tag[data-tag="${tag}"]`)) return;
  if (tag && !wasOpen) wasOpen = jobs.map(j => j.classList.contains('open'));
  active = tag;
  document.body.classList.toggle('filtering', !!tag);
  leaves.forEach(l => l.classList.toggle('match', !!tag && has(l, tag)));
  jobs.forEach((j, i) => {
    const hit = !!tag && $$('.bul > li.match', j).length > 0;
    j.classList.toggle('has', hit);
    if (tag) j.classList.toggle('open', hit);
    else if (wasOpen) j.classList.toggle('open', wasOpen[i]);
    $('.job-head', j).setAttribute('aria-expanded', j.classList.contains('open'));
  });
  if (!tag) wasOpen = null;
  $$('.chip, .tag').forEach(el => el.classList.toggle('on', !!tag && el.dataset.tag === tag));
  bar.hidden = !tag;
  if (tag) {
    const n = leaves.filter(l => has(l, tag)).length;
    const label = ($(`.chip[data-tag="${tag}"]`) || $(`.tag[data-tag="${tag}"]`)).firstChild.textContent;
    msg.textContent = `${label}: ${n} ${n === 1 ? 'place' : 'places'} on this page`;
    if (scroll) setTimeout(() => { const f = $('.match'); f && f.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }, 340);
  }
}
$$('.chip').forEach(c => c.addEventListener('click', () => { if (!c.classList.contains('zero')) filter(c.dataset.tag, true); }));
$$('.tag').forEach(t => t.addEventListener('click', () => filter(t.dataset.tag, false)));
$('#fclear').addEventListener('click', () => filter(null));

/* ---------- light / dark ---------- */
function setTheme(t) {
  const root = document.documentElement; root.classList.add('theming');
  root.dataset.theme = t; try { localStorage.setItem('theme', t); } catch (e) {}
  $('#tc').content = t === 'dark' ? '#121214' : '#fbfaf8';
  dispatchEvent(new Event('themechange'));
  setTimeout(() => root.classList.remove('theming'), 320);
}
const flip = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('#theme').addEventListener('click', flip);
$('#tc').content = document.documentElement.dataset.theme === 'dark' ? '#121214' : '#fbfaf8';

/* ---------- quick jump (Cmd/Ctrl+K) ---------- */
const pal = $('#pal'), q = $('#palq'), list = $('#pall');
const items = [
  ...$$('.toc a').map(a => ({ t: a.textContent, k: 'section', go: () => a.click() })),
  { t: 'Switch light / dark', k: 'theme', go: flip },
  { t: 'Email Fawaz', k: 'contact', go: () => location.href = 'mailto:afawaz0202@gmail.com' },
  { t: 'Open LinkedIn', k: 'link', go: () => window.open('https://www.linkedin.com/in/fawazahmedd/', '_blank', 'noopener') },
  { t: 'Open GitHub', k: 'link', go: () => window.open('https://github.com/FawazAhmed02', '_blank', 'noopener') },
  ...$$('.chip:not(.zero)').map(c => ({ t: c.firstChild.textContent, k: `filter · ${counts[c.dataset.tag]}`, go: () => filter(c.dataset.tag, true) })),
];
let shown = [], sel = 0;
function draw() {
  const s = q.value.trim().toLowerCase();
  shown = items.filter(i => i.t.toLowerCase().includes(s)).slice(0, 9);
  sel = Math.min(sel, Math.max(shown.length - 1, 0));
  list.innerHTML = shown.map((i, n) => `<li role="option" data-n="${n}" aria-selected="${n === sel}">${i.t}<span>${i.k}</span></li>`).join('') || '<li>No match</li>';
}
function run(n) { const i = shown[n]; if (!i) return; pal.close(); i.go(); }
function openPal() { q.value = ''; sel = 0; draw(); pal.showModal(); q.focus(); }
$('#openPal').addEventListener('click', openPal);
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPal(); }
  else if (e.key === 'Escape' && active && !pal.open) filter(null);
});
q.addEventListener('input', () => { sel = 0; draw(); });
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); draw(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
  else if (e.key === 'Enter') run(sel);
});
list.addEventListener('click', e => { const li = e.target.closest('li[data-n]'); if (li) run(+li.dataset.n); });
pal.addEventListener('click', e => { if (e.target === pal) pal.close(); });

/* Supabase Agent demo (Google Drive player, loaded only on click) */
{
  const dlg = document.getElementById('demo'), box = document.getElementById('demoV');
  if (dlg) {
    document.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => {
      box.innerHTML = `<iframe src="https://drive.google.com/file/d/${b.dataset.demo}/preview" allow="autoplay; fullscreen" allowfullscreen title="Supabase Agent demo"></iframe>`;
      dlg.showModal();
    }));
    document.getElementById('demoX').addEventListener('click', () => { dlg.close(); box.innerHTML = ''; });
    dlg.addEventListener('close', () => { box.innerHTML = ''; });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
}
