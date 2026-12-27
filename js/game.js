// The game itself: input, rules, the two cutscenes, and the main loop.
const $ = id => document.getElementById(id);
const canvas = $('stage');
const c = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let W, H, ground, houseX, scale;   // the size of the world
let game;                          // everything that changes while you play

function resize() {
  // The world is at least 720 tall and 560 wide, then scaled to fit the window.
  scale = Math.min(innerHeight / 720, innerWidth / 560);
  W = innerWidth / scale;
  H = innerHeight / scale;
  ground = H - 34;
  houseX = W - 480;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  c.lineJoin = c.lineCap = 'round';
  if (game) game.snow.resize(W);
}

function newGame() {
  Sound.hush();
  game = {
    round: 'hands',            // 'hands', 'shovel', or null during a cutscene
    storm: CONFIG.hands.stormSeconds,
    snow: new Snow(W, CONFIG.maxSnow),
    flakes: [], clumps: [], puffs: [],
    anger: 0, peakAnger: 0, shake: 0, flash: 0, freeze: 0,
    seconds: 0, shovelled: 0, scraping: 0,
    speech: null, nextShout: 0.4, lastLine: '',
    door: 0, doorTarget: 0, lightsOn: true, watching: true,
    lady: null,                // only exists while she is outside
    scene: null, wait: null,
    player: { x: W * 0.3, dir: 1, step: 0, tilt: 0, slapped: false },
    hasShovel: false, looseShovel: null,
    pointer: { x: W * 0.35, y: ground - 60, angle: 0 },
    keys: {},
  };
  game.snow.fill(CONFIG.startingSnow);
  $('ending').hidden = true;
  setHint('There is no shovel. Sweep the snow away with your hand.');
}

function setHint(text) {
  $('hint').textContent = text;
  $('hint').hidden = !text;
  game.hintLeft = 7;                            // seconds until it disappears
}

function say(text, anger, seconds = 2.2) {
  game.speech = { text, anger, age: 0, seconds };
  $('captions').textContent = text;
  Sound.say(text, anger);
}

// ---------- Input ----------

function movePointer(x, y) {
  const p = game.pointer;
  const distance = Math.hypot(x - p.x, y - p.y);
  if (game.round && distance > 0) {
    // Fast movements are cut into short steps so they leave no gaps.
    const steps = Math.ceil(distance / 12);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      shovelAt(p.x + (x - p.x) * t, p.y + (y - p.y) * t, distance / steps, Math.sign(x - p.x) || 1);
    }
  }
  p.x = x;
  p.y = y;
}

function shovelAt(x, y, distance, direction) {
  const tool = CONFIG[game.round];
  const surface = ground - game.snow.heightAt(x);
  if (y + tool.radius < surface) return;          // waving in the air does nothing
  const removed = game.snow.sweep(x, distance, tool);
  if (!removed) return;
  game.shovelled += removed;
  game.scraping = 1;
  if (Math.random() < Math.min(0.8, removed / 160)) {
    game.clumps.push({
      x, y: Math.min(y, surface),
      vx: direction * (120 + Math.random() * 260), vy: -260 - Math.random() * 300,
      size: 6 + Math.random() * 9 + (game.hasShovel ? 6 : 0),
      area: 0,
    });
  }
  // Bare hands drop some of it again.
  game.spilled = (game.spilled || 0) + removed * tool.spill;
  if (game.spilled > 200) {
    game.clumps.push({ x, y: Math.min(y, surface), vx: direction * 90, vy: -200, size: 9, area: game.spilled });
    game.spilled = 0;
  }
}

addEventListener('pointermove', e => {
  if (e.target === canvas) movePointer(e.clientX / scale, e.clientY / scale);
});
canvas.addEventListener('pointerdown', e => {
  const p = game.pointer;                       // jump there without shovelling on the way
  p.x = e.clientX / scale;
  p.y = e.clientY / scale;
});

// The first click or key press turns the sound on, wherever it lands.
let soundJustStarted = false;
for (const type of ['pointerdown', 'keydown']) {
  addEventListener(type, e => {
    if (Sound.ctx) return;
    Sound.unlock();
    soundJustStarted = e.target === $('sound');
    $('sound').textContent = 'Mute her';
    if (game.round === 'hands') game.nextShout = 0;
  });
}

addEventListener('keydown', e => {
  if (!e.key.startsWith('Arrow')) return;
  e.preventDefault();
  game.keys[e.key] = true;
});
addEventListener('keyup', e => { game.keys[e.key] = false; });
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? 'COME BACK HERE!' : 'Shovel it!';
  if (document.hidden) Sound.hush();
});
$('sound').addEventListener('click', () => {
  if (soundJustStarted) { soundJustStarted = false; return; }
  Sound.setMuted(!Sound.muted);
  $('sound').textContent = Sound.muted ? 'Let her shout' : 'Mute her';
});
$('again').addEventListener('click', newGame);

// ---------- Cutscenes ----------
// These are generators. `yield 1` waits a second; `yield fn` waits until fn() is true.

function walkTo(x, speed) {
  const lady = game.lady;
  lady.dir = Math.sign(x - lady.x) || lady.dir;
  lady.target = x;
  lady.speed = speed;
  return () => lady.x === x;
}

function* comeOutside(speed) {
  game.watching = false;
  game.doorTarget = 1;
  Sound.door();
  yield 0.35;
  const doorX = houseX + 355;
  game.lady = { x: doorX, target: doorX, dir: -1, speed: 0, step: 0, pose: null };
  const side = game.player.x < doorX ? 1 : -1;
  const x = Math.max(70, Math.min(W - 70, game.player.x + side * 118));
  yield walkTo(x, speed);
  game.lady.dir = -side;
  game.player.dir = side;
}

function* handoverScene() {
  game.round = null;
  setHint('');
  yield 0.6;
  yield* comeOutside(260);
  game.lady.pose = 'holding';
  yield 0.4;
  say(LINES.handover[0], 0, 1.3);
  yield 1.5;
  say(LINES.handover[1], 0, 1.7);
  yield 0.6;
  game.lady.pose = 'giving';
  yield 0.8;
  game.lady.pose = null;
  game.hasShovel = true;
  yield 0.5;
  yield walkTo(houseX + 355, 280);
  game.lady = null;
  game.doorTarget = 0;
  game.lightsOn = false;                        // she goes straight to bed
  yield 0.15;
  Sound.door();
  game.shake = 8;

  // The moment she is gone, it really comes down.
  game.round = 'shovel';
  game.storm = CONFIG.shovel.stormSeconds;
  setHint('Oh no. At least you have a shovel now.');
}

function* slapScene() {
  game.round = null;
  setHint('Lovely. All clear. She will be so pleased.');
  yield 1.6;
  setHint('');
  game.lightsOn = true;
  yield* comeOutside(620);
  game.shake = 14;
  game.lady.pose = 'fists';
  say(LINES.slap, 1, 2);
  yield 1.7;
  game.lady.pose = 'windup';
  yield 0.4;
  game.lady.pose = 'slap';
  Sound.slap();
  game.flash = 1;
  game.shake = 26;
  game.freeze = 0.12;
  const away = game.lady.dir;
  Object.assign(game.player, { slapped: true, vx: away * 330, vy: -420, y: 0, spin: away * 9 });
  game.looseShovel = { x: game.player.x + away * 60, y: ground - 90, vx: away * 60, vy: -760, angle: 0 };
  game.hasShovel = false;
  yield 0.7;
  game.lady.pose = 'running';
  game.speech = null;
  yield walkTo(away > 0 ? -160 : W + 160, 760);
  game.lady = null;
  yield 0.5;

  $('stats').textContent =
    `You spent ${Math.round(game.seconds)} seconds moving ${Math.round(game.shovelled / 900)} kg of snow. ` +
    `Her blood pressure peaked at ${Math.round(120 + game.peakAnger * 130)}.`;
  $('ending').hidden = false;
  $('again').focus();
}

function play(scene) {
  game.scene = scene;
  game.wait = 0;
}

function updateScene(dt) {
  if (!game.scene) return;
  if (typeof game.wait === 'number') {
    game.wait -= dt;
    if (game.wait > 0) return;
  } else if (!game.wait()) return;
  const { value, done } = game.scene.next();
  if (done) game.scene = null;
  else game.wait = value;
}

// ---------- Rules ----------

function updateStorm(dt) {
  const rules = CONFIG[game.round];
  if (rules) {
    game.seconds += dt;
    game.storm -= dt;
    if (game.storm > 0) {
      const perSecond = game.round === 'shovel' ? 230 : 95;
      const area = (rules.snowPerSecond * W) / perSecond;
      game.owed = (game.owed || 0) + perSecond * dt;
      for (; game.owed >= 1; game.owed--) {
        game.flakes.push({
          x: Math.random() * W, y: -10 - Math.random() * 20,
          size: 3 + Math.random() * 6, drift: Math.random() * TAU,
          speed: rules.fallSpeed * (0.75 + Math.random() * 0.5), area,
        });
      }
    }
  }

  for (const f of game.flakes) {
    f.y += f.speed * dt;
    f.x += Math.sin(f.y / 60 + f.drift) * 26 * dt;
    if (f.y > ground - game.snow.heightAt(f.x)) {
      game.snow.land(f.x, f.area);
      f.landed = true;
    }
  }
  for (const k of game.clumps) {
    k.vy += 1300 * dt;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    if (k.y > ground + 40 || (k.vy > 0 && k.y > ground - game.snow.heightAt(k.x))) {
      if (k.area) for (let i = -3; i <= 3; i++) game.snow.land(k.x + i * 9, k.area / 7);
      k.landed = true;
    }
  }
  game.flakes = game.flakes.filter(f => !f.landed);
  game.clumps = game.clumps.filter(k => !k.landed);
  game.snow.settle();

  const stormOver = game.round && game.storm <= 0 && !game.flakes.length;
  if (stormOver && game.snow.average() < CONFIG.clearedAt) {
    game.snow.fill(0);
    for (const k of game.clumps) k.area = 0;
    play(game.round === 'hands' ? handoverScene() : slapScene());
    game.round = null;
  } else if (stormOver) {
    setHint('It stopped! Clear every last bit.');
  }
}

function updateAnger(dt) {
  const goal = game.round === 'hands' ? Math.min(1, game.snow.average() / CONFIG.furiousAt) : 0;
  game.anger += (goal - game.anger) * Math.min(1, dt * 2.5);
  game.peakAnger = Math.max(game.peakAnger, game.anger);

  if (game.speech && (game.speech.age += dt) > game.speech.seconds) game.speech = null;
  if (game.round !== 'hands') return;

  game.nextShout -= dt;
  if (game.nextShout > 0) return;
  const level = Math.min(4, Math.floor(game.anger * 5));
  const choices = LINES.shouting[level].filter(line => line !== game.lastLine);
  const line = game.seconds < 1 ? LINES.shouting[0][0] : choices[Math.floor(Math.random() * choices.length)];
  game.lastLine = line;
  const seconds = Math.max(1.7, line.length * 0.07);
  say(line, Math.max(0.25, game.anger), seconds);
  if (!calm.matches) game.shake = Math.max(game.shake, 3 + level * 4);
  game.nextShout = seconds + 1.2 - game.anger;
}

function updatePeople(dt) {
  const p = game.player, pointer = game.pointer;

  const kx = (game.keys.ArrowRight ? 1 : 0) - (game.keys.ArrowLeft ? 1 : 0);
  if (kx) movePointer(Math.max(0, Math.min(W, pointer.x + kx * 1100 * dt)), ground - game.snow.heightAt(pointer.x));

  if (p.slapped) {
    if (p.vx) {
      p.vy += 1300 * dt;
      p.x = Math.max(210, Math.min(W - 210, p.x + p.vx * dt));
      p.y += p.vy * dt;
      p.tilt += p.spin * dt;
      if (p.y >= 0) Object.assign(p, { y: 0, vx: 0, tilt: Math.sign(p.spin) * 1.45, y0: -28 });
    }
  } else if (game.round) {
    const side = pointer.x > p.x ? 1 : -1;
    const goal = Math.max(50, Math.min(W - 50, pointer.x - side * 95));
    if (Math.abs(pointer.x - p.x) > 110) {
      const move = (goal - p.x) * Math.min(1, dt * 6);
      p.x += move;
      p.step += Math.abs(move) * 0.07;
    }
    p.dir = side;
  }

  const lady = game.lady;
  if (lady) {
    const gap = lady.target - lady.x;
    const move = Math.sign(gap) * Math.min(Math.abs(gap), lady.speed * dt);
    lady.x += move;
    lady.step = move ? lady.step + Math.abs(move) * 0.05 : 0;
  }
  if (game.looseShovel) {
    const s = game.looseShovel;
    if (s.y < ground - 6 || s.vy < 0) {
      s.vy += 1300 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += 11 * dt;
    } else Object.assign(s, { y: ground - 6, angle: 0.05 });
  }

  game.door += (game.doorTarget - game.door) * Math.min(1, dt * 14);
  game.shake *= Math.exp(-dt * 5);
  game.flash = Math.max(0, game.flash - dt * 5);
  Sound.setScrape(game.scraping);
  game.scraping = Math.max(0, game.scraping - dt * 8);

  // Steam from her ears, or snores from the bedroom
  const steaming = game.watching && game.anger > 0.45;
  const snoring = game.round === 'shovel';
  if (Math.random() < dt * (steaming ? 14 * game.anger : snoring ? 1.3 : 0)) {
    game.puffs.push({
      x: houseX + 140 + (snoring ? 0 : (Math.random() < 0.5 ? -62 : 62)), y: ground - (snoring ? 300 : 370),
      vx: snoring ? -30 : (Math.random() - 0.5) * 130, age: 0, zed: snoring,
    });
  }
  for (const puff of game.puffs) {
    puff.age += dt;
    puff.x += puff.vx * dt;
    puff.y -= 75 * dt;
  }
  game.puffs = game.puffs.filter(puff => puff.age < (puff.zed ? 2.4 : 0.9));
}

// ---------- Drawing ----------

function drawLadyInWindow() {
  const shouting = game.speech ? 0.35 + 0.65 * Math.abs(Math.sin(game.speech.age * 13)) : 0;
  const wild = game.anger, t = performance.now() / 1000;
  c.save();
  c.beginPath();
  c.rect(houseX - 200, 0, 700, ground - 232);     // hides her below the window sill
  c.clip();
  Art.lady(c, {
    x: houseX + 142, y: ground - 128 + Math.sin(t * 14) * 4 * wild,
    scale: 1.02, anger: wild, mouth: shouting,
    front: { x: -92, y: -196 + Math.sin(t * (8 + wild * 16)) * (12 + wild * 26) },
    back: { x: 84, y: -170 + Math.cos(t * (7 + wild * 14)) * (8 + wild * 24) },
  });
  c.restore();
}

function drawLadyOutside() {
  const lady = game.lady;
  const poses = {
    holding: { front: { x: -60, y: -110 }, holdingShovel: true },
    giving: { front: { x: -92, y: -118 }, holdingShovel: true },
    fists: { front: { x: -66, y: -182 }, back: { x: 78, y: -182 } },
    windup: { front: { x: 74, y: -222 }, openHand: true },
    slap: { front: { x: -112, y: -142 }, openHand: true },
    running: { front: { x: -76, y: -226 }, back: { x: 80, y: -226 }, openHand: true },
  };
  const furious = ['fists', 'windup', 'slap'].includes(lady.pose) || lady.speed > 600;
  const mouth = game.speech ? 0.2 + 0.8 * Math.abs(Math.sin(game.speech.age * 13)) : lady.pose === 'running' ? 0.8 : 0;
  Art.lady(c, { ...lady, y: ground, anger: furious ? 1 : 0, mouth, ...poses[lady.pose] });
}

function drawTool() {
  const p = game.player, pointer = game.pointer;
  const sx = p.x + p.dir * 24, sy = ground - 88;
  const angle = Math.atan2(sy - pointer.y, sx - pointer.x);
  if (game.hasShovel) {
    const reach = Math.min(125, Math.hypot(sx - pointer.x, sy - pointer.y));
    Art.shovel(c, pointer.x, pointer.y, angle);
    const hx = pointer.x + Math.cos(angle) * reach, hy = pointer.y + Math.sin(angle) * reach;
    Art.limb(c, sx, sy, hx, hy, '#ffb01f', 16);
    Art.ellipse(c, hx, hy, 12, 12, '#2f9f94');
  } else {
    Art.limb(c, sx, sy, pointer.x + Math.cos(angle) * 20, pointer.y + Math.sin(angle) * 20, '#ffb01f', 16);
    Art.mitten(c, pointer.x, pointer.y, angle);
  }
}

function drawSpeech() {
  const s = game.speech;
  if (!s) return;
  const pop = calm.matches ? 1 : Math.min(1, s.age * 9) + Math.max(0, 0.15 - s.age) * 1.5;
  const narrow = W < 960;
  const maxWidth = narrow ? Math.min(460, W - 190) : 380;
  if (game.lady) {
    const x = Math.max(240, Math.min(W - 240, game.lady.x));
    Art.bubble(c, s.text, x, ground - 390, game.lady.x, ground - 275, s.anger, pop, maxWidth);
  } else if (narrow) {
    // Stay below the gauge and hint, and above her head.
    const y = Math.min(ground - 500, Math.max(ground - 680, 200 / scale));
    Art.bubble(c, s.text, W / 2, y, houseX + 110, ground - 400, s.anger, pop, maxWidth);
  } else {
    Art.bubble(c, s.text, houseX - 265, ground - 440, houseX + 62, ground - 325, s.anger, pop, maxWidth);
  }
}

function draw() {
  c.save();
  if (game.shake > 0.4 && !calm.matches)
    c.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);

  Art.background(c, W, H, ground, game.anger * 0.8);
  Art.house(c, houseX, ground, game.door, game.lightsOn);
  if (game.watching) drawLadyInWindow();
  Art.windowSill(c, houseX, ground);

  for (const puff of game.puffs) {
    c.globalAlpha = Math.max(0, 1 - puff.age / (puff.zed ? 2.4 : 0.9));
    if (puff.zed) {
      c.font = `${24 + puff.age * 14}px "Bowlby One", Impact, sans-serif`;
      c.fillStyle = '#fff';
      c.fillText('Z', puff.x, puff.y);
    } else Art.ellipse(c, puff.x, puff.y, 10 + puff.age * 18, 9 + puff.age * 15, '#fff', 4);
    c.globalAlpha = 1;
  }

  const p = game.player;
  Art.player(c, { ...p, y: ground + (p.y || 0) + (p.y0 || 0), idleArms: !game.round });
  if (!game.round && game.hasShovel) Art.shovel(c, p.x + p.dir * 46, ground - 22, -Math.PI / 2, 0.8);
  if (game.lady) drawLadyOutside();
  if (game.looseShovel) Art.shovel(c, game.looseShovel.x, game.looseShovel.y, game.looseShovel.angle, 0.8);

  Art.snow(c, game.snow, W, H, ground);

  c.fillStyle = '#fff';
  c.beginPath();
  for (const f of game.flakes) {
    c.moveTo(f.x + f.size, f.y);
    c.arc(f.x, f.y, f.size, 0, TAU);
  }
  c.fill();
  for (const k of game.clumps) Art.ellipse(c, k.x, k.y, k.size, k.size * 0.85, '#fff', 4);
  if (game.round) drawTool();
  drawSpeech();
  c.restore();

  if (game.flash && !calm.matches) {
    c.fillStyle = `rgba(255,255,255,${game.flash})`;
    c.fillRect(0, 0, W, H);
  }
  $('gauge-fill').style.width = `${Math.round(8 + game.anger * 92)}%`;
  $('gauge-label').textContent = game.round === 'shovel' ? 'Fast asleep' : 'Her blood pressure';
}

function update(dt) {
  if (game.freeze > 0) { game.freeze -= dt; return; }   // a tiny pause sells the slap
  updateStorm(dt);
  updateAnger(dt);
  updatePeople(dt);
  game.hintLeft -= dt;
  if (game.hintLeft < 0) $('hint').hidden = true;
  updateScene(dt);
}

let last = 0;
function frame(now) {
  update(Math.min(0.05, (now - last) / 1000));
  draw();
  last = now;
  requestAnimationFrame(frame);
}

resize();
newGame();
requestAnimationFrame(now => { last = now; frame(now); });
