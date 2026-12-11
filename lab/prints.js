// Every print in the lab, drawn here in code onto one sheet: chest prints,
// thigh marks, deck graphics and the human's face. Own drawings; no image
// files. The sheet is 4 x 4 cells; row 0 is the top row.
//   (0,0) hoodie chest   (1,0) shirt pocket mark   (2,0) tee chest   (3,0) thigh marks
//   (1,1) Sunrise  (2,1) Tide  (3,1) Arrow      deck graphics
//   (0,2) Night grid  (1,2) Checker  (2,2) Split
//   (0,3) face, eyes open   (1,3) face, eyes shut
export const SHEET = 1024;
const N = 4;

// Draw in a cell with its own 0..100 square. m: empty margin (0..100).
function inCell(c, col, row, draw) {
  const s = SHEET / N;
  c.save();
  c.beginPath();
  c.rect(col * s, row * s, s, s);
  c.clip();
  c.translate(col * s, row * s);
  c.scale(s / 100, s / 100);
  draw();
  c.restore();
}
const fill = (c, colour) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, 100, 100);
};
function poly(c, pts, colour) {
  c.fillStyle = colour;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function ring(c, x, y, r, w, colour, a0 = 0, a1 = Math.PI * 2) {
  c.strokeStyle = colour;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r, a0, a1);
  c.stroke();
}
function dot(c, x, y, r, colour) {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
// our own mark: three slanted bars
function mark(c, x, y, s, colour) {
  for (let k = 0; k < 3; k++) {
    const o = k * s * 0.42;
    poly(c, [[x + o, y + s], [x + o + s * 0.3, y + s], [x + o + s * 0.62, y + s * (0.52 - k * 0.2)], [x + o + s * 0.32, y + s * (0.52 - k * 0.2)]], colour);
  }
}

function face(c, shut) {
  const ink = '#23202a';
  for (const sx of [-1, 1]) {
    const x = 50 + sx * 21;
    // brow
    c.strokeStyle = ink;
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 11, 36);
    c.quadraticCurveTo(x, 31, x + 11, 35 + sx * 0);
    c.stroke();
    if (shut) {
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(x - 10, 54);
      c.quadraticCurveTo(x, 59, x + 10, 54);
      c.stroke();
      continue;
    }
    // eye: white, big iris, pupil, two highlights, heavy upper lash
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(x, 53, 10.5, 11.5, 0, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.beginPath();
    c.ellipse(x, 53, 10.5, 11.5, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#3a6fe0';
    c.beginPath();
    c.ellipse(x, 55, 7.6, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#16234f';
    c.beginPath();
    c.ellipse(x, 54, 4, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7fb4ff';
    c.beginPath();
    c.ellipse(x, 61, 5, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    dot(c, x - 3.4, 49, 2.6, '#ffffff');
    dot(c, x + 3.6, 58, 1.3, '#ffffff');
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 12, 49);
    c.quadraticCurveTo(x, 37, x + 12, 49);
    c.stroke();
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - 9, 63);
    c.quadraticCurveTo(x, 66.5, x + 9, 63);
    c.stroke();
  }
  // nose and mouth
  c.strokeStyle = '#b07a5e';
  c.lineWidth = 1.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(50, 66);
  c.lineTo(48.4, 70.5);
  c.stroke();
  c.strokeStyle = ink;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(43, 79);
  c.quadraticCurveTo(50, 83.5, 57, 79);
  c.stroke();
  // blush
  c.fillStyle = 'rgba(240, 120, 120, 0.28)';
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.ellipse(50 + sx * 27, 69, 7, 3.4, 0, 0, Math.PI * 2);
    c.fill();
  }
}

// c: a 2D canvas context of SHEET x SHEET pixels.
export function drawSheet(c) {
  c.clearRect(0, 0, SHEET, SHEET);
  // hoodie chest: a round sun badge with our mark
  inCell(c, 0, 0, () => {
    // the cell is laid 20 cm wide and 14 cm high, so the drawing is
    // squeezed sideways here to come out round on the chest
    c.save();
    c.translate(50, 54);
    c.scale(0.715, 1);
    c.translate(-50, -54);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      poly(c, [[50 + Math.cos(a - 0.13) * 34, 54 + Math.sin(a - 0.13) * 34], [50 + Math.cos(a) * 45, 54 + Math.sin(a) * 45], [50 + Math.cos(a + 0.13) * 34, 54 + Math.sin(a + 0.13) * 34]], '#ff8a2a');
    }
    dot(c, 50, 54, 36, '#ffd23f');
    ring(c, 50, 54, 36, 4.5, '#23252b');
    ring(c, 50, 54, 27, 2.5, '#23252b');
    mark(c, 30, 37, 32, '#23252b');
    c.restore();
  });
  // shirt pocket mark: a shield with our mark and a bar under it
  inCell(c, 1, 0, () => {
    poly(c, [[14, 10], [86, 10], [86, 52], [50, 84], [14, 52]], '#23252b');
    poly(c, [[21, 17], [79, 17], [79, 49], [50, 75], [21, 49]], '#f4f1ea');
    mark(c, 30, 20, 30, '#e2483b');
    poly(c, [[20, 88], [80, 88], [80, 96], [20, 96]], '#23252b');
  });
  // tee chest: stacked bars and a wheel
  inCell(c, 2, 0, () => {
    poly(c, [[10, 30], [90, 30], [84, 42], [10, 42]], '#23252b');
    poly(c, [[10, 48], [78, 48], [72, 60], [10, 60]], '#f4f1ea');
    poly(c, [[10, 66], [66, 66], [60, 78], [10, 78]], '#23252b');
    dot(c, 80, 70, 10, '#f4f1ea');
    dot(c, 80, 70, 4, '#23252b');
  });
  // thigh marks: pale bars, a tick row and our mark (no lettering)
  inCell(c, 3, 0, () => {
    const pale = '#e9e2c8';
    poly(c, [[12, 20], [70, 20], [64, 34], [12, 34]], pale);
    poly(c, [[12, 40], [52, 40], [46, 54], [12, 54]], '#f26a1b');
    poly(c, [[58, 40], [88, 40], [82, 54], [52, 54]], pale);
    for (let k = 0; k < 6; k++) poly(c, [[12 + k * 9, 62], [17 + k * 9, 62], [17 + k * 9, 72], [12 + k * 9, 72]], pale);
    mark(c, 66, 60, 20, pale);
  });
  // Sunrise deck: sun and rays over stripes
  inCell(c, 1, 1, () => {
    fill(c, '#f26a1b');
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      poly(c, [[50, 50], [50 + Math.cos(a) * 120, 50 + Math.sin(a) * 120], [50 + Math.cos(a + 0.22) * 120, 50 + Math.sin(a + 0.22) * 120]], '#ffd23f');
    }
    dot(c, 50, 50, 22, '#f4f1ea');
    ring(c, 50, 50, 22, 3, '#23252b');
    poly(c, [[0, 86], [100, 86], [100, 92], [0, 92]], '#23252b');
    poly(c, [[0, 8], [100, 8], [100, 14], [0, 14]], '#23252b');
  });
  // Tide deck: waves
  inCell(c, 2, 1, () => {
    fill(c, '#2f62d6');
    const tones = ['#35b8a6', '#f4f1ea', '#1d2b4a', '#6fc3f2', '#35b8a6', '#f4f1ea'];
    tones.forEach((t, k) => {
      c.fillStyle = t;
      c.beginPath();
      const y = 14 + k * 15;
      c.moveTo(0, y);
      for (let x = 0; x <= 100; x += 5) c.lineTo(x, y + Math.sin(x * 0.2 + k * 1.3) * 5);
      c.lineTo(100, y + 7);
      for (let x = 100; x >= 0; x -= 5) c.lineTo(x, y + 7 + Math.sin(x * 0.2 + k * 1.3 + 0.8) * 5);
      c.closePath();
      c.fill();
    });
  });
  // Arrow deck: chevrons along the board
  inCell(c, 3, 1, () => {
    fill(c, '#35b36b');
    for (let k = 0; k < 6; k++) {
      const y = 96 - k * 17;
      poly(c, [[6, y], [50, y - 15], [94, y], [94, y - 8], [50, y - 23], [6, y - 8]], k % 2 ? '#23252b' : '#ffd23f');
    }
  });
  // Night grid deck
  inCell(c, 0, 2, () => {
    fill(c, '#1a1030');
    c.strokeStyle = '#ff3fa0';
    c.lineWidth = 1.6;
    for (let k = 0; k <= 10; k++) {
      c.beginPath();
      c.moveTo(k * 10, 0);
      c.lineTo(k * 10, 100);
      c.moveTo(0, k * 10);
      c.lineTo(100, k * 10);
      c.stroke();
    }
    dot(c, 50, 50, 20, '#ff3fa0');
    dot(c, 58, 44, 17, '#1a1030');
    for (const [x, y] of [[20, 14], [78, 22], [30, 84], [84, 78], [14, 52]]) dot(c, x, y, 2.4, '#9cf4ff');
  });
  // Checker deck
  inCell(c, 1, 2, () => {
    fill(c, '#f4f1ea');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) poly(c, [[i * 25, j * 12.5], [i * 25 + 25, j * 12.5], [i * 25 + 25, j * 12.5 + 12.5], [i * 25, j * 12.5 + 12.5]], '#e2483b');
    poly(c, [[0, 44], [100, 44], [100, 56], [0, 56]], '#23252b');
    mark(c, 38, 44, 12, '#f4f1ea');
  });
  // Split deck: two fields and a bolt
  inCell(c, 2, 2, () => {
    fill(c, '#f2c230');
    poly(c, [[0, 0], [100, 0], [100, 30], [0, 70]], '#22b8b0');
    poly(c, [[56, 10], [30, 54], [48, 54], [38, 92], [72, 42], [52, 42], [66, 10]], '#23252b');
  });
  inCell(c, 0, 3, () => face(c, false));
  inCell(c, 1, 3, () => face(c, true));
}
