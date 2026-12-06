const canvas = document.querySelector('.hero-dna');
const context = canvas.getContext('2d');
const hero = canvas.closest('.hero');
const motionButton = hero.querySelector('.hero-motion');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;

let width = 0;
let height = 0;
let visible = false;
let paused = reducedMotion.matches;
let frame = 0;
let previous = 0;
let elapsed = 0;

function createParticles() {
  let seed = 69;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: 112 }, () => ({
    x: .25 + random() * .8,
    y: random(),
    size: .6 + random() ** 3 * 4.8,
    brightness: .09 + random() * .34,
    phase: random() * tau,
  }));
}

const particles = createParticles();

function drawParticles(time) {
  for (const p of particles) {
    const x = width * p.x + Math.sin(time * .19 + p.phase) * 10;
    const y = height * p.y + Math.cos(time * .24 + p.phase) * 12;
    const glow = .76 + .24 * Math.sin(time * .55 + p.phase);
    context.fillStyle = `rgba(95, 202, 255, ${p.brightness * glow * .15})`;
    context.beginPath();
    context.arc(x, y, p.size * 2.6, 0, tau);
    context.fill();
    context.fillStyle = `rgba(181, 230, 252, ${p.brightness * glow})`;
    context.beginPath();
    context.arc(x, y, p.size * .72, 0, tau);
    context.fill();
  }
}

function makeHelix({ cx, cy, length, radius, tilt, phase, turns, detail }) {
  const segments = [];
  const cosine = Math.cos(tilt);
  const sine = Math.sin(tilt);
  const project = (fraction, strand) => {
    const angle = fraction * turns * tau + phase + strand * Math.PI;
    const axial = (fraction - .5) * length;
    const across = Math.cos(angle) * radius;
    const depth = Math.sin(angle);
    const perspective = 1 + depth * .22;
    return {
      x: cx + (axial * cosine - across * sine) * perspective,
      y: cy + (axial * sine + across * cosine) * perspective,
      depth,
    };
  };
  const add = (a, b, rung, depth = (a.depth + b.depth) / 2) => segments.push({ a, b, depth, rung });

  for (let i = 0; i < detail; i++) {
    const start = i / detail;
    const end = (i + 1) / detail;
    add(project(start, 0), project(end, 0), false);
    add(project(start, 1), project(end, 1), false);
  }

  const rungs = Math.round(turns * 13);
  for (let i = 0; i < rungs; i++) {
    const t = (i + .5) / rungs;
    const a = project(t, 0);
    const b = project(t, 1);
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, depth: 0 };
    add(a, middle, true, a.depth * .51);
    add(middle, b, true, b.depth * .51);
  }

  return segments.sort((a, b) => a.depth - b.depth);
}

function drawHelix(config, strength) {
  const foreground = strength === 1;
  const tubeWidth = config.radius * (foreground ? .15 : .14);
  for (const { a, b, depth, rung } of makeHelix(config)) {
    const distance = (depth + 1) / 2;
    const weight = tubeWidth * (rung ? .34 : 1) * (.66 + distance * .48);
    const opacity = strength * (.32 + distance * .66);
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.lineWidth = weight * (foreground ? 2.45 : 2.8);
    context.strokeStyle = `rgba(29, 143, 225, ${opacity * (rung ? .13 : .19)})`;
    context.stroke();
    context.lineWidth = weight;
    context.strokeStyle = `rgba(44, 167, 237, ${opacity * (rung ? .54 : .91)})`;
    context.stroke();
    if (foreground) {
      context.lineWidth = weight * (rung ? .28 : .34);
      context.strokeStyle = rung
        ? `rgba(187, 237, 255, ${opacity * .73})`
        : `rgb(${Math.round(68 + distance * 101)}, ${Math.round(139 + distance * 82)}, ${Math.round(186 + distance * 63)})`;
      context.stroke();
    }
  }
}

function draw(time) {
  const narrow = width <= 730;
  const radius = Math.min(height * (narrow ? .15 : .169), width * .214);
  context.clearRect(0, 0, width, height);
  context.lineCap = 'round';

  drawHelix({
    cx: width * .69, cy: height * .29, length: width * .77,
    radius: radius * .54, tilt: -.5, phase: 1.3 - time * .16, turns: 3.1, detail: 66,
  }, .26);
  drawHelix({
    cx: width * .69, cy: height * .82, length: width * .88,
    radius: radius * .36, tilt: .18, phase: .8 + time * .15, turns: 2.9, detail: 59,
  }, .17);
  drawParticles(time);
  drawHelix({
    cx: width * (narrow ? .71 : .755), cy: height * (narrow ? .66 : .49),
    length: Math.hypot(width * (narrow ? 1.03 : .83), height * .39),
    radius, tilt: narrow ? -.45 : .28, phase: 1.4 + time * .47,
    turns: narrow ? 1.42 : 2.26, detail: narrow ? 106 : 150,
  }, 1);
}

function schedule() {
  if (!frame && visible && !paused && !document.hidden) {
    frame = requestAnimationFrame(animate);
  }
}

function animate(now) {
  frame = 0;
  if (!visible || paused || document.hidden) return;
  if (!previous || now - previous >= 30) {
    elapsed += previous ? Math.min(now - previous, 70) / 1000 : 0;
    previous = now;
    draw(elapsed);
  }
  schedule();
}

function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (!width || !height) return;
  const density = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  draw(elapsed);
  schedule();
}

function setPaused(value) {
  paused = value;
  previous = 0;
  motionButton.textContent = paused ? 'Play animation' : 'Pause animation';
  schedule();
}

if (context) {
  motionButton.hidden = false;
  motionButton.addEventListener('click', () => setPaused(!paused));
  reducedMotion.addEventListener('change', (event) => setPaused(event.matches));
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    schedule();
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    previous = 0;
    schedule();
  }).observe(hero);
  new ResizeObserver(resize).observe(canvas);
  setPaused(paused);
  resize();
}
