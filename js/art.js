// Drawing only. Nothing in this file changes the game.
const INK = '#1b1524';
const TAU = Math.PI * 2;

const Art = {
  // Fill the current shape, then outline it in ink.
  ink(c, fill, width = 5) {
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = width;
    c.strokeStyle = INK;
    c.stroke();
  },

  ellipse(c, x, y, rx, ry, fill, width, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    this.ink(c, fill, width);
  },

  box(c, x, y, w, h, r, fill, width) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    this.ink(c, fill, width);
  },

  line(c, points, color, width) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  },

  // A bendy arm or leg.
  limb(c, x1, y1, x2, y2, color, width, bend = 20) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + bend;
    for (const [style, w] of [[INK, width + 9], [color, width]]) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(mx, my, x2, y2);
      c.strokeStyle = style;
      c.lineWidth = w;
      c.stroke();
    }
  },

  mix(a, b, t) {
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  },

  background(c, W, H, ground, anger) {
    c.fillStyle = this.mix([35, 86, 107], [120, 26, 34], anger);
    c.fillRect(0, 0, W, H);

    c.fillStyle = '#ffe9a8';
    c.beginPath();
    c.arc(W * 0.3, ground - 470, 46, 0, TAU);
    c.fill();

    // Distant hills
    c.fillStyle = this.mix([74, 131, 152], [160, 58, 58], anger);
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W + 40; x += 40) c.lineTo(x, ground - 150 - Math.sin(x / 170) * 45);
    c.lineTo(W + 40, H);
    c.fill();

    // Pine trees
    for (let i = 0; i * 150 < W; i++) {
      const x = 40 + i * 150, s = 0.8 + ((i * 7) % 5) / 9;
      this.box(c, x - 8, ground - 40, 16, 40, 0, '#6b4030');
      for (let k = 0; k < 3; k++) {
        const y = ground - 30 - k * 48 * s, w = (66 - k * 15) * s, h = 82 * s;
        c.beginPath();
        c.moveTo(x - w, y);
        c.lineTo(x, y - h);
        c.lineTo(x + w, y);
        c.closePath();
        this.ink(c, '#17434a');
        c.beginPath();
        c.moveTo(x - w * 0.36, y - h * 0.64);
        c.lineTo(x, y - h);
        c.lineTo(x + w * 0.36, y - h * 0.64);
        c.quadraticCurveTo(x + w * 0.12, y - h * 0.5, x, y - h * 0.62);
        c.quadraticCurveTo(x - w * 0.12, y - h * 0.5, x - w * 0.36, y - h * 0.64);
        this.ink(c, '#fff', 4);
      }
    }

    // Ground
    c.fillStyle = '#8d7a66';
    c.fillRect(0, ground, W, H - ground);
    this.line(c, [[0, ground], [W, ground]], INK, 5);
  },

  // Local coordinates: 0,0 is the bottom left corner of the house.
  house(c, x, ground, door, lightsOn) {
    c.save();
    c.translate(x, ground);
    this.box(c, 350, -590, 54, 130, 0, '#8f2f28');
    this.box(c, 342, -604, 70, 24, 6, '#fff');
    this.box(c, 0, -440, 440, 440, 0, '#c9473a');
    c.fillStyle = '#a93a30';
    for (let row = 0; row < 14; row++)
      for (let k = 0; k < 5; k++)
        if ((row * 3 + k * 5) % 7 < 2) c.fillRect(20 + k * 84 + (row % 2) * 34, -424 + row * 30, 40, 13);

    // Roof with snow on it
    c.beginPath();
    c.moveTo(-40, -430);
    c.lineTo(60, -545);
    c.lineTo(380, -545);
    c.lineTo(480, -430);
    c.closePath();
    this.ink(c, '#4a2b3a', 6);
    c.beginPath();
    c.moveTo(-22, -452);
    c.lineTo(60, -556);
    c.lineTo(380, -556);
    c.lineTo(462, -452);
    for (let k = 0; k < 11; k++) c.quadraticCurveTo(440 - k * 44, -425 - (k % 2) * 12, 418 - k * 44, -458);
    c.closePath();
    this.ink(c, '#fff', 6);

    // Window
    this.box(c, 22, -418, 236, 190, 4, '#fff3d6', 6);
    this.box(c, 36, -404, 208, 176, 0, lightsOn ? '#ffd23f' : '#2c2a44');
    if (lightsOn) {
      c.fillStyle = '#ffbf1f';
      for (let k = 0; k < 6; k++) c.fillRect(46 + k * 36, -401, 12, 170);
    }
    for (const side of [36, 214]) this.box(c, side, -404, 30, 176, [0, 0, 14, 14], '#2f7f79');

    // Door: 0 is shut, 1 is open
    this.box(c, 296, -262, 118, 262, 4, '#fff3d6', 6);
    this.box(c, 306, -252, 98, 252, 0, '#ffd23f');
    const w = 98 * (1 - door * 0.82);
    this.box(c, 306, -252, w, 252, 0, '#2f7f79');
    if (door < 0.4) {
      this.box(c, 306 + w * 0.2, -226, w * 0.6, 74, 6, '#255f5b', 4);
      this.ellipse(c, 306 + w * 0.84, -120, 7, 7, '#ffd23f', 4);
    }
    c.restore();
  },

  // Drawn after her, so she leans out over it.
  windowSill(c, x, ground) {
    c.save();
    c.translate(x, ground);
    this.box(c, 10, -236, 260, 24, 5, '#fff3d6', 6);
    c.restore();
  },

  // Local coordinates: 0,0 is between her feet and she faces left.
  lady(c, p) {
    const { x, y, dir = -1, scale = 1, anger = 0, mouth = 0, step = 0, asleep = false } = p;
    const front = p.front || { x: -52, y: -92 };   // hand positions
    const back = p.back || { x: 50, y: -92 };
    const skin = this.mix([245, 190, 160], [232, 62, 40], anger);
    const swing = Math.sin(step) * 26;

    c.save();
    c.translate(x, y - Math.abs(Math.sin(step)) * 7);
    c.scale(-dir * scale, scale);

    // Legs, stockings, slippers
    for (const s of [-1, 1]) {
      const fx = s * 18 + swing * s;
      this.limb(c, s * 17, -58, fx, -12, '#d9c7f0', 13, 0);
      this.ellipse(c, fx - 9, -8, 22, 11, '#7de0c0');
    }

    this.limb(c, 34, -138, back.x, back.y, '#ff5f9e', 22, 16);
    this.ellipse(c, back.x, back.y, 13, 13, skin);

    // Dressing gown
    c.beginPath();
    c.moveTo(-30, -152);
    c.quadraticCurveTo(-62, -90, -56, -42);
    c.quadraticCurveTo(0, -28, 58, -42);
    c.quadraticCurveTo(62, -96, 32, -152);
    c.closePath();
    this.ink(c, '#ff5f9e');
    c.beginPath();
    c.moveTo(-26, -152);
    c.lineTo(-8, -100);
    c.lineTo(22, -152);
    this.ink(c, '#ffc2da');
    this.line(c, [[-56, -88], [0, -80], [58, -88]], '#c2286b', 10);

    // Hair behind the face
    for (const [hx, hy, r] of [[34, -196, 32], [44, -232, 32], [18, -258, 32], [-18, -260, 28], [36, -168, 18]])
      this.ellipse(c, hx, hy, r, r, '#e9e6f2');

    // Face, with a jaw that drops when she shouts
    const jaw = mouth * 24;
    c.beginPath();
    c.moveTo(-46, -218);
    c.bezierCurveTo(-46, -266, 40, -266, 42, -212);
    c.bezierCurveTo(44, -170 + jaw, 20, -146 + jaw, -8, -146 + jaw);
    c.bezierCurveTo(-36, -146 + jaw, -48, -176, -46, -218);
    this.ink(c, skin);

    // Curlers
    for (const [hx, hy, a] of [[-32, -258, -0.5], [2, -272, 0], [36, -258, 0.5]]) {
      c.save();
      c.translate(hx, hy);
      c.rotate(a);
      this.box(c, -17, -12, 34, 24, 9, '#7de0c0');
      this.line(c, [[-6, -9], [-6, 9]], INK, 3);
      this.line(c, [[5, -9], [5, 9]], INK, 3);
      c.restore();
    }

    // Ear and earring
    this.ellipse(c, 36, -204, 9, 13, skin, 4);
    this.ellipse(c, 37, -186, 5, 5, '#ffd23f', 3);

    // Mouth
    if (mouth > 0.08) {
      this.ellipse(c, -17, -168 + jaw * 0.45, 17 + mouth * 5, 4 + mouth * 20, '#5a0f1c', 4);
      this.ellipse(c, -15, -160 + jaw * 0.9, 10 * mouth + 2, 7 * mouth, '#ff7d8f', 2);
      this.box(c, -20, -172 + jaw * 0.45 - mouth * 18, 9, 11, 2, '#fff', 3);
    } else {
      c.beginPath();
      c.moveTo(-32, -164);
      c.quadraticCurveTo(-18, asleep ? -160 : -173, -2, -164);
      c.lineWidth = 5;
      c.strokeStyle = INK;
      c.stroke();
    }

    // Glasses and eyes
    const bulge = 1 + anger * 0.3;
    for (const ex of [-32, 8]) {
      this.ellipse(c, ex, -216, 17 * bulge, 16 * bulge, '#fff', 5);
      this.ellipse(c, ex - 5, -214, 5 - anger * 1.5, 5 - anger * 1.5, INK, 1);
      if (anger > 0.5) {
        this.line(c, [[ex + 15, -224], [ex + 7, -219]], '#e5281b', 2);
        this.line(c, [[ex + 15, -208], [ex + 6, -211]], '#e5281b', 2);
      }
    }
    this.line(c, [[25, -218], [36, -214]], INK, 5);
    const frown = 5 + anger * 11;
    this.line(c, [[-54, -240 - anger * 4], [-20, -240 + frown]], '#8f8aa3', 9);
    this.line(c, [[28, -246 - anger * 4], [-6, -240 + frown]], '#8f8aa3', 9);

    // Nose and wart
    c.beginPath();
    c.moveTo(-16, -210);
    c.quadraticCurveTo(-52, -196, -50, -182);
    c.quadraticCurveTo(-38, -172, -14, -184);
    this.ink(c, skin);
    this.ellipse(c, -40, -192, 3, 3, '#7b4a3a', 1);

    // Front arm, and whatever it is holding
    if (p.holdingShovel) this.shovel(c, front.x - 4, front.y + 78, -Math.PI / 2, 0.8);
    this.limb(c, -26, -138, front.x, front.y, '#ff5f9e', 22, 16);
    if (p.openHand) {
      for (let k = 0; k < 4; k++) this.ellipse(c, front.x - 13 + k * 9, front.y - 20, 5.5, 16, skin, 4);
      this.ellipse(c, front.x + 21, front.y - 2, 6, 12, skin, 4, 0.7);
    }
    this.ellipse(c, front.x, front.y, p.openHand ? 18 : 14, p.openHand ? 17 : 14, skin);
    c.restore();
  },

  // Local coordinates: 0,0 is between your feet.
  player(c, p) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.tilt || 0);
    c.scale(p.dir || 1, 1);
    const swing = Math.sin(p.step || 0) * 14;
    for (const s of [-1, 1]) {
      this.limb(c, s * 13, -45, s * 14 + swing * s, -10, '#3d4f8f', 15, 0);
      this.ellipse(c, s * 14 + swing * s + 5, -7, 17, 9, '#7a4a2f');
    }
    this.box(c, -34, -108, 68, 72, 22, '#ffb01f');
    this.line(c, [[0, -104], [0, -40]], INK, 4);
    if (p.idleArms) {
      this.limb(c, -28, -92, -42, -56, '#ffb01f', 16, 0);
      this.limb(c, 28, -92, 42, -56, '#ffb01f', 16, 0);
    }
    this.ellipse(c, 0, -138, 35, 33, '#e8a87f');
    if (p.slapped) {
      c.globalAlpha = 0.75;
      c.fillStyle = '#e5281b';
      c.beginPath();
      c.ellipse(18, -126, 9, 8, 0, 0, TAU);
      for (let k = 0; k < 4; k++) c.ellipse(9 + k * 6, -139 + Math.abs(k - 1.5), 2.4, 8, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      for (const ex of [-10, 14]) {
        this.line(c, [[ex - 6, -150], [ex + 6, -138]], INK, 4);
        this.line(c, [[ex + 6, -150], [ex - 6, -138]], INK, 4);
      }
      this.ellipse(c, 0, -120, 8, 5, '#5a0f1c', 4);
    } else {
      this.ellipse(c, -8, -142, 4, 5, INK, 1);
      this.ellipse(c, 14, -142, 4, 5, INK, 1);
      this.line(c, [[-16, -156], [-4, -159]], INK, 4);
      this.line(c, [[22, -156], [10, -159]], INK, 4);
      c.beginPath();
      c.moveTo(-6, -120);
      c.quadraticCurveTo(4, -129, 14, -120);
      c.lineWidth = 4;
      c.strokeStyle = INK;
      c.stroke();
    }
    this.ellipse(c, 6, -132, 7, 6, '#ff7d6b', 3);
    c.beginPath();
    c.moveTo(-36, -152);
    c.bezierCurveTo(-36, -196, 36, -196, 36, -152);
    c.closePath();
    this.ink(c, '#2f9f94');
    this.box(c, -40, -164, 80, 17, 8, '#7de0c0');
    this.ellipse(c, 0, -190, 11, 11, '#fff');
    c.restore();
  },

  // `angle` points from the blade towards the handle.
  shovel(c, x, y, angle, scale = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    this.limb(c, 0, 0, 150, 0, '#c98a4b', 8, 0);
    this.limb(c, 150, -14, 150, 14, '#e5281b', 8, 0);
    c.beginPath();
    c.moveTo(16, -40);
    c.lineTo(16, 40);
    c.quadraticCurveTo(-34, 46, -42, 28);
    c.lineTo(-42, -28);
    c.quadraticCurveTo(-34, -46, 16, -40);
    this.ink(c, '#e5281b', 6);
    this.line(c, [[-28, -16], [4, -16]], '#ff8d7f', 5);
    c.restore();
  },

  mitten(c, x, y, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    this.ellipse(c, -4, -19, 9, 15, '#2f9f94', 5, 0.5);
    this.ellipse(c, -10, 0, 27, 21, '#2f9f94', 5);
    this.box(c, 10, -15, 15, 30, 5, '#7de0c0');
    c.restore();
  },

  snow(c, snow, W, H, ground) {
    const trace = (drop) => {
      c.beginPath();
      c.moveTo(-10, H + 10);
      snow.heights.forEach((h, i) => c.lineTo(i * snow.columnWidth, ground + 10 - h + Math.min(drop, h)));
      c.lineTo(W + 20, H + 10);
      c.closePath();
    };
    trace(0);
    this.ink(c, '#fff', 6);
    trace(26);
    c.fillStyle = '#d5ebf3';
    c.fill();
    trace(80);
    c.fillStyle = '#b4d8e6';
    c.fill();
  },

  // A speech bubble that gets spikier as she gets angrier.
  bubble(c, text, x, y, tailX, tailY, anger, pop, maxWidth) {
    const size = 25 + anger * 15;
    c.font = `${size}px "Bowlby One", Impact, sans-serif`;
    const rows = [''];
    for (const word of text.split(' ')) {
      const longer = `${rows.at(-1)} ${word}`.trim();
      if (c.measureText(longer).width > maxWidth && rows.at(-1)) rows.push(word);
      else rows[rows.length - 1] = longer;
    }
    const width = Math.max(...rows.map(r => c.measureText(r).width));
    const rx = width * 0.58 + 30, ry = rows.length * size * 0.72 + 34;

    c.save();
    c.translate(x, y);
    c.scale(pop, pop);
    c.beginPath();
    const a = Math.atan2(tailY - y, tailX - x) + Math.PI / 2;   // sideways to the tail
    c.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
    c.lineTo(tailX - x, tailY - y);
    c.lineTo(-Math.cos(a) * 24, -Math.sin(a) * 24);
    c.closePath();
    this.ink(c, '#fff', 6);
    c.beginPath();
    const points = 44, spike = anger * 0.17;
    for (let i = 0; i < points; i++) {
      const turn = (i / points) * TAU, r = i % 2 ? 1 + spike : 1;
      c.lineTo(Math.cos(turn) * rx * r, Math.sin(turn) * ry * r);
    }
    c.closePath();
    this.ink(c, '#fff', 6);
    c.beginPath();                      // hides the line where the tail joins
    c.ellipse(0, 0, rx * 0.93, ry * 0.93, 0, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    c.fillStyle = anger > 0.5 ? '#c9190d' : INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    rows.forEach((row, i) => c.fillText(row, 0, (i - (rows.length - 1) / 2) * size * 1.12));
    c.restore();
  },
};
