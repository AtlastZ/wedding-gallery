const pad = i => String(i).padStart(2, '0');
const all = [...Array.from({ length: 27 }, (_, i) => pad(i + 1)), '29', '32', '35', '37', '38', '40'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// gallery: bento tiles sized by orientation, a double-size feature every 7th photo
const portrait = new Set(['03','04','05','09','10','11','12','25','27','29','32','35','40']);
const grid = document.getElementById('gallery-grid');
grid.innerHTML = all.map((n, i) => `<figure data-n="${n}" class="tile ${portrait.has(n) ? 'tall' : 'wide'}${i % 7 ? '' : ' feature'}" style="--d:${i % 4}" tabindex="0" role="button" aria-label="เปิดรูป ${n}"><img src="images/thumb/${n}.jpg" alt="" loading="lazy"></figure>`).join('');
// set filters, with a FLIP animation so tiles glide to their new place
const sets = { all, pink: all.filter(n => n <= '27'), white: all.filter(n => n > '27') };
let view = all;
const filterBtns = [...document.querySelectorAll('.filters button')];
filterBtns.forEach(b => b.addEventListener('click', () => {
  view = sets[b.dataset.set];
  filterBtns.forEach(x => x.setAttribute('aria-pressed', x === b));
  const tiles = [...grid.children], before = new Map(tiles.map(t => [t, t.getBoundingClientRect()]));
  tiles.forEach(t => { t.getAnimations().forEach(a => a.cancel()); t.hidden = !view.includes(t.dataset.n); });
  if (reduce) return;
  tiles.forEach(t => {
    if (t.hidden) return;
    const a = before.get(t), z = t.getBoundingClientRect();
    if (!a.width) return void t.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
    t.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - z.left}px,${a.top - z.top}px) scale(${a.width / z.width},${a.height / z.height})` },
               { transformOrigin: '0 0', transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
  });
}));
// one light sweep across a card the first time it is revealed
const flash = (el, delay) => {
  if (reduce) return;
  const f = document.createElement('i'); f.className = 'flash'; f.setAttribute('aria-hidden', 'true'); el.append(f);
  f.animate([{ opacity: 0, transform: 'translateX(-100%)' }, { opacity: 1, offset: .4 }, { opacity: 0, transform: 'translateX(100%)' }], { duration: 1100, delay, easing: 'ease-out' }).onfinish = () => f.remove();
};
const tileIO = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), flash(e.target, e.target.style.getPropertyValue('--d') * 90 + 250), tileIO.unobserve(e.target))), { threshold: .15 });
[...grid.children].forEach(t => tileIO.observe(t));
grid.addEventListener('pointermove', e => { // cursor-follow light
  const t = e.target.closest('.tile'); if (!t) return;
  const r = t.getBoundingClientRect();
  t.style.setProperty('--mx', `${e.clientX - r.left}px`); t.style.setProperty('--my', `${e.clientY - r.top}px`);
});

// 3D ring (portrait shots look best on the ring)
const ringIds = ['03','04','05','09','10','11','12','25','27'];
const ring = document.getElementById('ring');
const step = 360 / ringIds.length;
const radius = () => ring.offsetWidth / 2 / Math.tan(Math.PI / ringIds.length) + 40;
ring.innerHTML = ringIds.map(n => `<figure data-n="${n}" tabindex="0" role="button" aria-label="เปิดรูป ${n}"><img src="images/thumb/${n}.jpg" alt="" loading="lazy" draggable="false"></figure>`).join('');
const layout = () => [...ring.children].forEach((f, i) => f.style.transform = `rotateY(${i * step}deg) translateZ(${radius()}px)`);
layout(); addEventListener('resize', layout);

let angle = 0, vel = reduce ? 0 : -0.12, drag = null, moved = 0;
const stage = ring.parentElement;
stage.addEventListener('pointerdown', e => { drag = e.clientX; moved = 0; });
addEventListener('pointermove', e => { if (drag === null) return; const d = e.clientX - drag; drag = e.clientX; moved += Math.abs(d); vel = d * 0.25; });
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => drag = null));
stage.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { vel = -e.deltaX * 0.05; e.preventDefault(); } }, { passive: false });
(function spin() {
  angle += vel;
  if (drag === null) vel += ((reduce ? 0 : -0.12) - vel) * 0.03; // ease back to idle spin
  ring.style.transform = `translateZ(${-radius()}px) rotateX(-6deg) rotateY(${angle}deg)`;
  requestAnimationFrame(spin);
})();

// lightbox
const lb = document.getElementById('lightbox'), lbImg = lb.querySelector('.lb-photo');
const lbCount = lb.querySelector('.lb-count'), lbStrip = lb.querySelector('.lb-strip');
let list = all, cur = 0, opener = null;
const avgColour = img => { // 1x1 downscale = average colour of the photo
  try { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return `rgb(${r} ${g} ${b})`; }
  catch { return '#0d0b0c'; }
};
const show = i => {
  cur = (i + list.length) % list.length;
  const n = list[cur], thumb = `images/thumb/${n}.jpg`;
  lbImg.src = thumb; // cached already, so it shows (and morphs) at once; the full photo swaps in when loaded
  const full = new Image(); full.onload = () => list[cur] === n && (lbImg.src = full.src); full.src = `images/full/${n}.jpg`;
  const t = new Image(); t.onload = () => list[cur] === n && lb.style.setProperty('--tint', avgColour(t)); t.src = thumb;
  lb.style.setProperty('--bg', `url(${thumb})`);
  lbImg.alt = `รูปที่ ${cur + 1} จาก ${list.length}`;
  lbCount.textContent = `${cur + 1} / ${list.length}`;
  [...lbStrip.children].forEach((s, k) => k === cur ? s.setAttribute('aria-current', 'true') : s.removeAttribute('aria-current'));
  lbStrip.children[cur].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
};
const openFrom = f => {
  list = f.closest('#gallery-grid') ? view : all;
  lbStrip.innerHTML = list.map((n, k) => `<button type="button" aria-label="ไปที่รูป ${k + 1}"><img src="images/thumb/${n}.jpg" alt="" width="${portrait.has(n) ? 37 : 84}" height="56"></button>`).join('');
  opener = document.activeElement;
  const thumb = f.querySelector('img');
  const open = () => {
    thumb.style.viewTransitionName = '';
    lb.hidden = false; document.body.style.overflow = 'hidden';
    show(list.indexOf(f.dataset.n)); lb.querySelector('.lb-close').focus();
  };
  // thumbnail grows into the photo; browsers without View Transitions get the CSS fade
  const morph = !reduce && document.startViewTransition && f.parentElement !== ring;
  lb.classList.toggle('morph', !!morph);
  if (morph) { thumb.style.viewTransitionName = 'photo'; document.startViewTransition(open); } else open();
};
const hide = () => { lb.hidden = true; document.body.style.overflow = ''; opener?.focus(); };
document.addEventListener('click', e => {
  const f = e.target.closest('figure[data-n]');
  if (f && !(f.parentElement === ring && moved > 5)) openFrom(f);
});
lbStrip.addEventListener('click', e => { const s = e.target.closest('button'); if (s) show([...lbStrip.children].indexOf(s)); });
let swipeX = null; // swipe left/right on the photo
lbImg.addEventListener('pointerdown', e => { swipeX = e.clientX; lbImg.setPointerCapture(e.pointerId); });
lbImg.addEventListener('pointercancel', () => swipeX = null);
lbImg.addEventListener('pointerup', e => {
  if (swipeX === null) return;
  const d = e.clientX - swipeX; swipeX = null;
  if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1));
});
lb.querySelector('.lb-close').onclick = hide;
lb.querySelector('.lb-prev').onclick = () => show(cur - 1);
lb.querySelector('.lb-next').onclick = () => show(cur + 1);
let downOn = null;
lb.addEventListener('pointerdown', e => downOn = e.target);
lb.addEventListener('click', e => e.target === downOn && (e.target === lb || e.target.classList.contains('lb-backdrop')) && hide());
addEventListener('keydown', e => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return e.preventDefault();
  const f = e.target.closest?.('figure[data-n]');
  if (lb.hidden) { if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openFrom(f); } return; }
  if (e.key === 'Tab') { // keep focus inside the dialog
    const b = [...lb.querySelectorAll('button')], i = b.indexOf(document.activeElement);
    e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
  }
  if (e.key === 'Escape') hide();
  if (e.key === 'ArrowLeft') show(cur - 1);
  if (e.key === 'ArrowRight') show(cur + 1);
});

// interactive light: one rAF loop drives the drifting sheen (auto / mouse / device tilt) and the 8° pointer tilt
if (!reduce) {
  const sheen = document.querySelector('.sheen');
  let px = null, py = null, lastInput = -1e9, sx = innerWidth / 2, sy = innerHeight / 3;
  let tiltEl = null, tx = 0, ty = 0, cx = 0, cy = 0;
  const release = () => { if (!tiltEl) return; tiltEl.style.transition = 'transform .5s'; tiltEl.style.transform = ''; tiltEl = null; };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; // touch drags scroll the page, they must not tilt it
    px = e.clientX; py = e.clientY; lastInput = performance.now();
    const t = e.target.closest('.tile, .card');
    if (t !== tiltEl) { release(); if (t) { tiltEl = t; cx = cy = 0; t.style.transition = 'none'; } }
    if (t) { const r = t.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; }
  }, { passive: true });
  addEventListener('scroll', release, { passive: true }); // the element under a still mouse changes while scrolling
  document.documentElement.addEventListener('mouseleave', () => { release(); lastInput = -1e9; });
  const clamp = v => Math.max(-1, Math.min(1, v));
  const onTilt = e => {
    if (e.gamma == null) return;
    px = innerWidth * (.5 + clamp(e.gamma / 30) * .5); py = innerHeight * (.5 + clamp((e.beta - 45) / 30) * .5); lastInput = performance.now();
  };
  const DOE = window.DeviceOrientationEvent;
  // iOS asks for permission on the first tap (the same tap that starts the music); denied or missing = auto drift only
  if (DOE?.requestPermission) addEventListener('click', () => DOE.requestPermission().then(s => s === 'granted' && addEventListener('deviceorientation', onTilt), () => {}), { once: true });
  else addEventListener('deviceorientation', onTilt);
  (function frame(t) {
    requestAnimationFrame(frame);
    if (!lb.hidden) return; // the sheen sits under the lightbox: no work while it is open
    const live = px !== null && t - lastInput < 2500;
    const gx = live ? px : innerWidth * (.5 + .38 * Math.sin(t / 7000)), gy = live ? py : innerHeight * (.45 + .3 * Math.sin(t / 9100 + 1));
    sx += (gx - sx) * .05; sy += (gy - sy) * .05;
    sheen.style.transform = `translate3d(${sx}px,${sy}px,0)`;
    if (tiltEl) { cx += (tx - cx) * .15; cy += (ty - cy) * .15; tiltEl.style.transform = `perspective(900px) rotateY(${cx * 8}deg) rotateX(${-cy * 8}deg)`; }
  })(performance.now());
}

// parallax
const layers = [...document.querySelectorAll('[data-depth]')];
const parallax = () => layers.forEach(el => {
  const r = el.parentElement.getBoundingClientRect();
  el.style.transform = `translate3d(0,${-r.top * el.dataset.depth}px,0)`;
});
if (!reduce) { parallax(); addEventListener('scroll', () => requestAnimationFrame(parallax), { passive: true }); }

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), e.target.matches('.frame, .card, .interlude-strip figure') && flash(e.target, 400), io.unobserve(e.target))), { threshold: .2 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// countdown / since
const day = new Date('2027-01-17T00:00:00+07:00');
const cd = document.getElementById('countdown');
const tick = () => {
  const now = Date.now();
  if (now >= day && now < day.getTime() + 864e5) { cd.innerHTML = '<div>วันนี้คือวันสำคัญของเรา ♡</div>'; return; }
  const s = Math.abs(day - now) / 1000, past = now > day;
  const [d, h, m] = [s / 86400, s % 86400 / 3600, s % 3600 / 60].map(Math.floor);
  cd.innerHTML = `<div><b>${d}</b>วัน</div><div><b>${h}</b>ชั่วโมง</div><div><b>${m}</b>นาที</div>` +
    (past ? '<div style="align-self:end">ที่เราได้แต่งงานกัน ♡</div>' : '');
};
tick(); setInterval(tick, 30000);

/* background music: browsers block audible autoplay, so start on the first tap/key unless muted before */
const bgm = document.getElementById('bgm'), bgmBtn = document.getElementById('bgmToggle');
bgm.volume = 0.4;
let bgmMuted = false;
try { bgmMuted = localStorage.getItem('bgm-muted') === '1'; } catch {}
const bgmShow = on => { bgmBtn.setAttribute('aria-pressed', on); bgmBtn.setAttribute('aria-label', on ? 'ปิดเพลง' : 'เปิดเพลง'); };
const bgmPlay = () => bgm.play().then(() => bgmShow(true), () => bgmShow(false));
bgm.addEventListener('pause', () => bgmShow(false));
bgmBtn.addEventListener('click', () => {
  bgmMuted = !bgm.paused;
  try { localStorage.setItem('bgm-muted', bgmMuted ? '1' : '0'); } catch {}
  bgmMuted ? bgm.pause() : bgmPlay();
});
const bgmFirst = e => {
  if (e.target === bgmBtn) return; // the button's own click handles it
  removeEventListener('pointerdown', bgmFirst); removeEventListener('keydown', bgmFirst);
  if (!bgmMuted && bgm.paused) bgmPlay();
};
addEventListener('pointerdown', bgmFirst); addEventListener('keydown', bgmFirst);
