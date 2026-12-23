const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- colours for each stop: Carmin, Orange, Saffron, Cedar ---------- */
const tints = [[138, 8, 8], [190, 52, 6], [222, 152, 18], [74, 34, 20]];
const inks = [[255, 227, 216], [255, 227, 216], [58, 2, 3], [255, 227, 216]];
const colour = (list, s) => {
  const i = Math.min(Math.floor(s), list.length - 2), t = s - i;
  return `rgb(${list[i].map((v, k) => Math.round(mix(v, list[i + 1][k], t))).join()})`;
};

const track = $('.track'), pin = $('.pin'), nav = $('#nav');
const words = $$('.word'), copies = $$('.copy');
const story = $('.story'), wide = $('.wide'), frame = $('.frame'), foot = $('.foot');

// split the story into words so each one can light up on its own
const reveal = $('.reveal');
reveal.innerHTML = reveal.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const bits = $$('span', reveal);

let last = scrollY;
addEventListener('scroll', () => {
  // the menu steps aside while reading down, and returns on the way up
  const free = scrollY > track.offsetHeight - innerHeight + 40;
  if (Math.abs(scrollY - last) > 4) { nav.classList.toggle('away', free && scrollY > last); last = scrollY; }
}, { passive: true });

let y = scrollY, mx = 0, tilt = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; });

// 0 when the element's top reaches `from`, 1 when it has scrolled `len` further
const progress = (el, from, len) => clamp((y - (el.offsetTop - from)) / len);

function draw() {
  const vw = innerWidth, vh = innerHeight;
  const p = progress(track, 0, track.offsetHeight - vh);

  // each word rests for a moment, then hands over to the next
  const raw = p * 3.35, i = Math.min(Math.floor(raw), 3), f = raw - i;
  const s = Math.min(3, i + ease(clamp((f - .32) / .68)));
  const drift = (raw - Math.min(3, Math.round(s))) * vw * .1;
  const gap = Math.max(vw * 1.22, vh * 1.5);
  words.forEach((w, n) => w.style.setProperty('--x', `${(n - s) * gap - drift}px`));

  const ink = colour(inks, s);
  pin.style.setProperty('--ink', ink);
  pin.style.setProperty('--tint', colour(tints, s));
  pin.style.setProperty('--photo', 1 - clamp((s - .12) / .55));

  // the bottle leaves its stone, moves to the centre and turns slightly
  const lift = ease(clamp(s / .9));
  const sw = Math.max(vw, vh * 1.5395), sh = sw / 1.5395;
  tilt += (mx - tilt) * .08;
  const st = $('.pin').style;
  const small = vw < 721;
  st.setProperty('--by', `${mix(0, vh * (small ? .53 : .5) - sh * .5184, lift)}px`);
  st.setProperty('--bs', mix(1, small ? .96 : clamp(vh * .72 / (sh * .5094), 1, 1.35), lift));
  st.setProperty('--br', `${calm ? 0 : lift * (Math.sin((s - 1) * 1.5) * 5 + tilt * 5)}deg`);

  copies.forEach((c, n) => {
    const o = clamp(1 - Math.abs(s - n) * 4);
    c.style.setProperty('--o', o); c.classList.toggle('on', o > 0);
  });

  const r = progress(story, vh * .62, story.offsetHeight * .72) * (bits.length + 6);
  bits.forEach((b, n) => b.style.setProperty('--o', mix(.16, 1, clamp((r - n) / 6))));

  const w = ease(progress(wide, vh * .55, vh * 1.15));
  frame.style.setProperty('--ix', `${mix(27, 0, w)}%`);
  frame.style.setProperty('--iy', `${mix(16, 0, w)}%`);
  frame.style.setProperty('--ir', `${mix(28, 0, w)}px`);
  frame.style.setProperty('--z', mix(2.1, 1.35, w));
  frame.style.setProperty('--o', clamp((w - .8) * 5));

  const q = progress(foot, vh, vh * .94);
  foot.style.setProperty('--fy', `${mix(34, 0, q)}%`);
  foot.style.setProperty('--fb', `${mix(46, 0, q)}%`);

  // the menu takes the colour that reads best on whatever is under it
  const line = y + 40;
  const onTrack = line < story.offsetTop;
  const onPeach = line >= story.offsetTop && line < wide.offsetTop + (w > .97 ? 0 : wide.offsetHeight);
  nav.style.setProperty('--ink', onTrack ? ink : onPeach ? '#3a0203' : '#ffe3d8');
}

// follow the scroll with a little weight
(function loop() {
  y += (scrollY - y) * (calm ? 1 : .14);
  if (Math.abs(scrollY - y) < .3) y = scrollY;
  draw();
  requestAnimationFrame(loop);
})();

/* ---------- shop and bag ---------- */
const bag = $('#bag'), items = {};
const picked = () => $('input[name=size]:checked');

$('#buy').addEventListener('change', () => {
  $('#price').textContent = picked().dataset.price;
  $('#shopBottle').style.transform = `scale(${picked().dataset.scale})`;
});
$('#buy').addEventListener('submit', e => {
  e.preventDefault();
  items[picked().value] = (items[picked().value] || 0) + 1;
  render(); bag.showModal();
});

function render() {
  const price = ml => +$(`input[value="${ml}"]`).dataset.price;
  const rows = Object.entries(items).filter(([, n]) => n > 0);
  $('#items').innerHTML = rows.map(([ml, n]) => `<li><img src="${$('#shopBottle').src}" alt="">
    <div><strong>Carmin, ${ml} ml</strong>€${price(ml) * n}</div>
    <div class="qty" style="flex:none"><button type="button" data-ml="${ml}" data-d="-1" aria-label="Remove one">−</button>${n}<button type="button" data-ml="${ml}" data-d="1" aria-label="Add one">+</button></div></li>`).join('');
  $('#bagCount').textContent = rows.reduce((t, [, n]) => t + n, 0);
  $('#total').textContent = rows.reduce((t, [ml, n]) => t + price(ml) * n, 0);
  $('#empty').hidden = rows.length > 0;
}
$('#items').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  items[b.dataset.ml] += +b.dataset.d; render();
});
$('#openBag').onclick = () => bag.showModal();
$('#closeBag').onclick = () => bag.close();
bag.addEventListener('click', e => { if (e.target === bag) bag.close(); });
