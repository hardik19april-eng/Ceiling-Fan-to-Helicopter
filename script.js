const $ = id => document.getElementById(id);
const ctx = $('view').getContext('2d');

// Each build step: a guess, some controls, and a test. test() returns [passed, message].
const steps = [
  { title: 'A fan on your head',
    story: 'You tie a ceiling fan to your head. Spin it up and jump.',
    q: 'What will happen?', opts: ['You fly away', 'You hop, then drop', 'The fan lifts only your hair'], a: 1,
    controls: [['speed', 'Fan speed (%)', 0, 100, 20]], button: 'Jump',
    test: v => { jump = 8 + v.speed / 12; return v.speed >= 90 ? [true, 'Full speed, and you still fell. A ceiling fan has far too little power.'] : [false, 'Thud. Try it at top speed.']; } },
  { title: 'Much bigger blades',
    story: 'Stretch the blades and add a real engine. Get lift between 105% and 130% of your weight. Blades over 32 ft hit the water tank.',
    q: 'Which helps lift?', opts: ['Longer blades and more power', 'Painting the blades', 'A heavier chair'], a: 0,
    controls: [['len', 'Blade length (ft)', 4, 40, 6], ['power', 'Engine power (%)', 0, 100, 20]], button: 'Test lift',
    live: v => 'Lift: ' + lift(v) + '% of your weight',
    test: v => v.len > 32 ? [false, 'CLANG. You hit the water tank.'] : lift(v) < 105 ? [false, 'Still on the ground.'] : lift(v) > 130 ? [false, 'You shot up like a cork. Ease off.'] : [true, 'You are in the air! But all your weight hangs from your neck.'] },
  { title: 'Save your neck',
    story: 'Bolt the fan to an iron pipe fixed on your gaming chair. A thin pipe bends. A very thick one is too heavy.',
    q: 'What should carry your weight?', opts: ['Your neck', 'Your ears', 'The chair'], a: 2,
    controls: [['pipe', 'Pipe thickness (cm)', 1, 12, 2]], button: 'Hang on it',
    test: v => v.pipe < 5 ? [false, 'The pipe bends like a noodle.'] : v.pipe > 7 ? [false, 'Too heavy to lift.'] : [true, 'The chair holds you. Now the whole chair is spinning and you feel dizzy.'] },
  { title: 'Stop the spinning',
    story: 'Add a long metal tail with a small rotor at the end. Balance it so the chair holds still. Push = tail length × rotor power, and you need about 900.',
    q: 'Why does the chair spin?', opts: ['The engine twists one way, so the body twists the other', 'The wind is bored', 'The chair has wheels'], a: 0,
    controls: [['boom', 'Tail length (ft)', 1, 20, 4], ['tail', 'Small rotor power (%)', 0, 100, 20]], button: 'Check balance',
    live: v => 'Tail push: ' + v.boom * v.tail + ' / 900',
    test: v => Math.abs(900 - v.boom * v.tail) <= 60 ? [true, 'Rock steady. This is the tail rotor. But you can only go up and down.'] : [false, v.boom * v.tail < 900 ? 'Still spinning. More push.' : 'Now you spin the other way!'] },
  { title: 'Learn to go forward',
    story: 'Add controls that change the angle of the big blades. Tilt them and reach the flag without nose-diving.',
    q: 'To move forward, the blades should tilt…', opts: ['Backward', 'Forward', 'Not at all'], a: 1,
    controls: [['tilt', 'Blade tilt (backward to forward)', -15, 15, 0]], button: 'Fly to the flag',
    test: v => v.tilt <= 0 ? [false, v.tilt ? 'You are reversing.' : 'Just hovering.'] : v.tilt < 4 ? [false, 'So slow the fuel runs out.'] : v.tilt > 9 ? [false, 'Nose dive!'] : [true, 'You reached the flag! Now try landing.'] },
  { title: 'Land without falling over',
    story: 'Fit two long metal frames under the chair. Choose how wide they sit and how fast you come down.',
    q: 'What keeps you upright on the ground?', opts: ['A single pole', 'Two long frames', 'A cushion on your head'], a: 1,
    controls: [['width', 'Gap between frames (ft)', 1, 9, 1], ['fall', 'Coming-down speed', 1, 10, 8]], button: 'Land',
    test: v => v.fall > 3 ? [false, 'CRUNCH. Come down gently.'] : v.width < 4 ? [false, 'You tip over sideways.'] : v.width > 7 ? [false, 'The frames snag on a fence.'] : [true, 'A soft landing on your new skids. But the wind slaps your face.'] },
  { title: 'Hide from the wind',
    story: 'Build a cabin around yourself. At speed 80 or more, keep the wind on your face under 25.',
    q: 'What is missing now?', opts: ['A cabin', 'A second chair', 'A bigger fan on your head'], a: 0,
    controls: [['cover', 'Cabin closed (%)', 0, 100, 0], ['air', 'Flying speed', 0, 120, 40]], button: 'Test flight',
    live: v => 'Wind on your face: ' + Math.round(v.air * (100 - v.cover) / 100),
    test: v => v.air < 80 ? [false, 'Fly faster to really test it.'] : v.air * (100 - v.cover) / 100 >= 25 ? [false, 'Your cheeks are flapping.'] : [true, 'Calm inside. Your helicopter is ready!'] }
];

let n, v, score, start, jump, hop, heli, keys = {}, guessed, passed;
const lift = v => Math.round((v.len / 30) ** 2 * (v.power / 100) ** 2 * 150);

function button(text, box, fn) {
  const b = document.createElement('button');
  b.textContent = text; b.onclick = () => fn(b); $(box).append(b); return b;
}
function slider([id, label, min, max, val]) {
  const l = document.createElement('label');
  l.innerHTML = `${label}: <output>${val}</output><input type="range" min="${min}" max="${max}" value="${val}">`;
  v[id] = val;
  l.lastChild.oninput = e => { v[id] = +e.target.value; l.querySelector('output').textContent = v[id]; };
  $('controls').append(l);
}
function say(text, good) { $('result').textContent = text; $('result').className = good ? 'good' : 'bad'; }
function points(p) { score = Math.max(0, score + p); $('score').textContent = 'Score ' + score; }

function load() {
  v = {}; hop = jump = 0; heli = null; passed = false;
  ['guess', 'controls', 'actions', 'result', 'readout'].forEach(i => $(i).textContent = '');
  $('steps').innerHTML = [...steps, 0].map((_, i) => `<li class="${i < n ? 'done' : i === n ? 'now' : ''}"></li>`).join('');
  if (n === steps.length) return flight();
  const s = steps[n];
  $('title').textContent = s.title; $('story').textContent = s.story;
  guessed = false;
  $('guess').innerHTML = `<p><b>Guess first:</b> ${s.q}</p>`;
  s.opts.forEach((o, i) => button(o, 'guess', b => {
    if (guessed) return;
    guessed = true;
    b.className = i === s.a ? 'right' : 'wrong';
    $('guess').querySelectorAll('button')[s.a].className = 'right';
    if (i === s.a) points(10);
    s.controls.forEach(slider);
    button(s.button, 'actions', () => {
      const [ok, msg] = s.test(v);
      say(msg, ok);
      if (ok && !passed) {
        passed = true; points(5);
        button(n === steps.length - 1 ? 'Take the pilot test' : 'Fix the next problem', 'actions', () => { n++; load(); scrollTo(0, 0); });
      }
    });
  }));
}

// Final mission: hold inside three rings, then land softly on the pad.
function flight() {
  $('title').textContent = 'Pilot test';
  $('story').textContent = 'Hold inside each ring for 3 seconds, then land gently on the H. Gusts twist you, so correct with the tail pedal. Sliders or arrow keys (A and D for the pedal).';
  [['lift', 'Throttle (50 hovers)', 0, 100, 40], ['tilt', 'Tilt', -10, 10, 0], ['pedal', 'Tail pedal', -10, 10, 0]].forEach(slider);
  button('Level out', 'actions', () => { setSlider(1, 0); setSlider(2, 0); setSlider(0, 50); });
  reset();
}
function setSlider(i, val) {
  const el = $('controls').querySelectorAll('input')[i];
  if (!el) return;
  el.value = val; el.oninput({ target: el });
}
function reset() {
  heli = { x: 70, y: 370, vx: 0, vy: 0, turn: 0, ring: 0, hold: 0, t: 0, done: false,
    rings: [[190, 230], [420, 110], [300, 260]] };
  setSlider(0, 40); setSlider(1, 0); setSlider(2, 0);
}
function fly(dt) {
  const h = heli;
  if (h.done) return;
  h.t += dt;
  const gust = Math.sin(h.t / 2.3) * 4 + Math.sin(h.t / 5) * 3;
  h.turn = Math.max(-40, Math.min(40, h.turn + (gust + v.pedal * 1.5) * dt));
  h.vx += (v.tilt * 7 + h.turn * 1.2 - h.vx) * dt;
  h.vy += ((50 - v.lift) * 2.4 - h.vy) * 1.5 * dt;
  h.x = Math.max(30, Math.min(570, h.x + h.vx * dt));
  h.y = Math.max(40, h.y + h.vy * dt);
  const r = h.rings[h.ring];
  if (r) {
    h.hold = Math.hypot(h.x - r[0], h.y - r[1]) < 45 ? h.hold + dt : 0;
    if (h.hold >= 3) { h.ring++; h.hold = 0; points(10); say('Ring ' + h.ring + ' done!', true); }
  }
  if (h.y >= 370) {
    const hard = h.vy > 45;
    h.y = 370;
    if (hard) { points(-5); say('Crash! You came down too fast. Try again.'); reset(); return; }
    h.vy = 0; h.vx *= 0.8;
    if (!r && Math.abs(h.x - 510) < 40 && v.lift < 50) finish();
  }
  $('readout').textContent = r ? `Ring ${h.ring + 1} of 3, holding ${h.hold.toFixed(1)}s. Twist: ${Math.round(h.turn)}` : 'Now land on the H.';
}
function finish() {
  heli.done = true; points(30);
  const rank = score >= 150 ? 'Chief test pilot' : score >= 120 ? 'Solid pilot' : 'Brave chair owner';
  say(`Landed! Final score ${score}. Your rank: ${rank}. Time: ${$('clock').textContent}.`, true);
  button('Fly again', 'actions', () => { n = steps.length; points(-score); load(); });
}

function line(x1, y1, x2, y2, w, c = '#17233f') {
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function box(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function dot(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

// Parts appear as the build goes on.
function machine(x, y, t) {
  const has = i => n > i || (n === i && passed);
  const spin = Math.cos(t * (n === 0 ? (v.speed || 0) / 4 : 18));
  ctx.save(); ctx.translate(x, y);
  if (n === 3 && !passed && v.tail !== undefined) {
    const off = (900 - v.boom * v.tail) / 900;
    if (Math.abs(900 - v.boom * v.tail) > 60) ctx.scale(Math.cos(t * off * 8), 1);
  }
  if (heli) ctx.rotate(v.tilt / 60);
  if (n >= 3) {
    const len = n === 3 ? 30 + (v.boom || 4) * 7 : 130;
    line(-15, -35, -len, -40, 7);
    line(-len, -40 - 24 * spin, -len, -40 + 24 * spin, 6, '#c9372c');
  }
  if (has(6)) { ctx.fillStyle = `rgba(120,180,220,${n === 6 && !passed ? v.cover / 130 : .55})`; ctx.beginPath(); ctx.ellipse(8, -38, 55, 48, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  if (n >= 2) { line(-18, -40, -18, 0, 9, '#c9372c'); line(-18, -8, 18, -8, 9, '#c9372c'); line(0, -8, 0, 0, 5); }
  // you
  line(0, -18, 0, -48, 11); line(0, -18, 20, -10, 8); line(20, -10, 22, 0, 8);
  dot(0, -60, 12, '#e8b48c');
  if (n >= 5) { const w = n === 5 ? (v.width || 1) * 8 : 40; line(-w, 8, w, 8, 6); line(-w / 2, 8, -10, -4, 4); line(w / 2, 8, 10, -4, 4); }
  const top = n >= 2 ? -112 : -78;
  line(0, n >= 2 ? -8 : -70, 0, top, n >= 2 ? (v.pipe && n === 2 ? v.pipe : 6) : 4);
  const size = n === 0 ? 30 : n === 1 ? (v.len || 6) * 4 : 120;
  line(-size * spin, top, size * spin, top, 8, '#ffc21c');
  dot(0, top, 7, '#17233f');
  ctx.restore();
}

let last = 0;
function frame(ms) {
  const dt = Math.min((ms - last) / 1000, .05), t = ms / 1000; last = ms;
  if (heli) fly(dt);
  ctx.clearRect(0, 0, 600, 420);
  box(0, 378, 600, 42, '#7ca66a');
  let x = 300, y = 368;
  if (n === 1 && passed) y = 290 + Math.sin(t * 2) * 8;
  if (n === 0 && jump) { hop += jump * dt * 14; jump -= 30 * dt; if (hop <= 0) hop = jump = 0; y -= hop; }
  if (n === 2 || n === 3) y = 290 + Math.sin(t * 2) * 8;
  if (n === 4) { x = passed ? 450 : 180; y = 260; line(490, 378, 490, 240, 4); box(490, 240, 45, 28, '#c9372c'); }
  if (n === 5) y = passed ? 366 : 250;
  if (n === 6) { y = 260; for (let i = 0; i < 8; i++) { const wx = 600 - ((t * (v.air || 0) * 4 + i * 90) % 650); line(wx, 150 + i * 23, wx + 30, 150 + i * 23, 2, '#6c93ad'); } }
  if (heli) {
    box(470, 372, 80, 8, '#17233f'); ctx.fillStyle = '#17233f'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('H', 502, 405);
    const r = heli.rings[heli.ring];
    if (r) { ctx.strokeStyle = '#c9372c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(r[0], r[1] - 40, 45, 0, 7); ctx.stroke(); }
    x = heli.x; y = heli.y;
  }
  machine(x, y, t);
  const s = steps[n];
  if (s && s.live && guessed) $('readout').textContent = s.live(v);
  if (start && !(heli && heli.done)) {
    const sec = Math.floor((Date.now() - start) / 1000);
    $('clock').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  requestAnimationFrame(frame);
}

addEventListener('keydown', e => {
  if (!heli) return;
  const k = { ArrowUp: [0, 'lift', 2], ArrowDown: [0, 'lift', -2], ArrowRight: [1, 'tilt', 1], ArrowLeft: [1, 'tilt', -1], d: [2, 'pedal', 1], a: [2, 'pedal', -1] }[e.key];
  if (!k) return;
  e.preventDefault();
  setSlider(k[0], v[k[1]] + k[2]);
});
function begin() { n = score = 0; points(0); start = Date.now(); load(); }
$('restart').onclick = begin;
begin();
requestAnimationFrame(frame);