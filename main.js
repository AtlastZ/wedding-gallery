const pad = i => String(i).padStart(2, '0');
const all = [...Array.from({ length: 27 }, (_, i) => pad(i + 1)), '29', '32', '35', '37', '38', '40'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// opening intro: <head> sets .intro-on on the first visit in a tab (.intro-still under reduced motion);
// it runs first so an error further down cannot leave the overlay stuck
const intro = document.getElementById('intro');
if (document.documentElement.classList.contains('intro-on')) {
  try { sessionStorage.setItem('intro-seen', '1'); } catch {}
  // shards spiral round the center by golden angle; near ones are soft to fake depth of field
  intro.querySelector('.cam').innerHTML = Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.4, r = 20 + (i % 5) * 9, z = -1100 + i * 100, near = z > 0;
    return `<i class="shard${near ? ' soft' : ''}" style="--x:${(Math.cos(a) * r).toFixed(1)}vw;--y:${(Math.sin(a) * r * .8).toFixed(1)}vh;--z:${z}px;--r:${i * 53 % 180 - 90}deg;--spin:${i % 2 ? 25 : -25}deg;--w:${near ? 18 : 4 + i % 3}px;--h:${140 + i * 37 % 220}px;--o:${near ? .5 : .55 + i % 3 * .15}"></i>`;
  }).join('');
  const root = document.documentElement, still = root.classList.contains('intro-still');
  let done;
  const enter = () => {
    if (intro.classList.contains('out')) return;
    clearTimeout(done); removeEventListener('keydown', key);
    root.classList.remove('intro-on');
    still ? intro.remove() : intro.classList.add('out');
  };
  // the first tap also starts the music (the bgm first-gesture listener sees the same event)
  const start = e => {
    if (!intro.classList.contains('wait')) return enter();
    intro.classList.remove('wait');
    if (still || e.target.closest?.('.intro-skip')) return enter();
    done = setTimeout(enter, 7500); // end of act 3, then straight into the hero
  };
  const key = e => (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && start(e);
  intro.addEventListener('click', start); addEventListener('keydown', key);
  intro.addEventListener('animationend', e => e.animationName === 'iOut' && intro.remove());
} else intro.remove();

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
const tileIO = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), tileIO.unobserve(e.target))), { threshold: .15 });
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

// tilt on hover (details card)
document.addEventListener('pointermove', e => {
  const t = e.target.closest('.tilt');
  document.querySelectorAll('.tilting').forEach(el => el !== t && (el.classList.remove('tilting'), el.style.transform = ''));
  if (!t || reduce || e.pointerType !== 'mouse') return;
  const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  t.classList.add('tilting');
  t.style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateZ(10px)`;
});

// parallax
const layers = [...document.querySelectorAll('[data-depth]')];
const parallax = () => layers.forEach(el => {
  const r = el.parentElement.getBoundingClientRect();
  el.style.transform = `translate3d(0,${-r.top * el.dataset.depth}px,0)`;
});
if (!reduce) { parallax(); addEventListener('scroll', () => requestAnimationFrame(parallax), { passive: true }); }

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .2 });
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
const bgmPlay = () => bgm.play().then(() => bgmShow(true), err => { console.warn('bgm: play() was blocked', err); bgmShow(false); });
bgm.addEventListener('pause', () => bgmShow(false));
bgmBtn.addEventListener('click', () => {
  bgmMuted = !bgm.paused;
  try { localStorage.setItem('bgm-muted', bgmMuted ? '1' : '0'); } catch {}
  bgmMuted ? bgm.pause() : bgmPlay();
});
// a touch pointerdown is not a user activation on phones, so iOS and Android refuse play() there;
// touchend, click and keydown are. Keep listening until playback really starts.
const firstEvents = ['touchend', 'click', 'keydown'];
const bgmFirst = e => {
  if (e.target === bgmBtn || bgmMuted || !bgm.paused) return; // the button's own click handles it
  bgmPlay();
};
bgm.addEventListener('playing', () => firstEvents.forEach(t => removeEventListener(t, bgmFirst)), { once: true });
firstEvents.forEach(t => addEventListener(t, bgmFirst));
