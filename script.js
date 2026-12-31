// ============================================================
// Xuân Đinh Mùi 2027 — Sơn Mài & Hội Chợ Tết Tương Tác
// Tính năng:
// 1. Ánh sáng bóng sơn mài theo con trỏ chuột
// 2. Canvas hoa Đào/Mai rơi + bụi vàng + pháo hoa + pháo giấy đỏ
// 3. Cổng sơn mài đôi & đốt dây pháo khai xuân
// 4. Web Audio API tổng hợp tiếng pháo, tiếng xóc đĩa & chuông lộc
// 5. Trò chơi Bầu Cua Tôm Cá (có ví Xu Lộc lưu localStorage)
// 6. Trò chơi Lắc Ống Xăm xin quẻ đầu năm
// 7. Trò chơi Hái Lộc Lì Xì (trúng Xu Lộc / Voucher / Lời chúc)
// 8. Cành hoa treo thẻ liễn điều ước + Link gửi riêng từng bạn
// ============================================================

const canvas = document.getElementById("tet-canvas");
const ctx = canvas.getContext("2d");
const sheen = document.getElementById("lacquer-sheen");

let width = 0;
let height = 0;
let petals = [];
let goldDust = [];
let particles = [];
let rockets = [];
let soundEnabled = false;
let audioCtx = null;
let currentVibe = "bac";

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FIREWORK_PALETTES = [
  ["#fff3c4", "#ffd25a", "#ff8e3c"], // Vàng kim - cam ấm
  ["#ffe5ad", "#ff5e62", "#ff9966"], // Đỏ son - vàng nhũ
  ["#fff7e6", "#ff8fb1", "#ffd25a"], // Hồng đào - vàng
  ["#fffbe6", "#7ef9ff", "#ffd25a"], // Ánh ngọc - vàng kim
  ["#ffe8a3", "#f2c97d", "#ffffff"], // Liễu rủ bạch kim
];
let skyFlash = 0;

// ---------- 1. Ánh sáng bóng sơn mài theo chuột ----------
if (!REDUCED_MOTION) {
  window.addEventListener("pointermove", (e) => {
    sheen.style.setProperty("--mx", `${e.clientX}px`);
    sheen.style.setProperty("--my", `${e.clientY}px`);
  });
}

// ---------- 2. Canvas: Hoa rơi, bụi vàng & pháo hoa ----------
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const petalCount = REDUCED_MOTION ? 10 : Math.min(46, Math.max(22, Math.floor(width / 30)));
  petals = Array.from({ length: petalCount }, () => createPetal(true));

  const dustCount = REDUCED_MOTION ? 8 : Math.min(34, Math.floor(width / 38));
  goldDust = Array.from({ length: dustCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 0.8 + Math.random() * 1.4,
    vy: -0.12 - Math.random() * 0.25,
    phase: Math.random() * Math.PI * 2,
  }));
}

function createPetal(randomY = false) {
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -20,
    size: 4.5 + Math.random() * 5.2,
    speedY: 0.45 + Math.random() * 0.82,
    speedX: -0.28 + Math.random() * 0.56,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
    sway: Math.random() * Math.PI * 2,
    alpha: 0.55 + Math.random() * 0.4,
  };
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ---------- 3. Âm thanh Web Audio (không cần file mp3) ----------
function ensureAudio() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playPop(volume = 0.14, pitch = 1000) {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const duration = 0.2;
  const size = Math.floor(audioCtx.sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.14));
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(pitch + Math.random() * 400, now);
  filter.Q.setValueAtTime(1.1, now);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
}

function playChime(freq = 660) {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.18);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.44);
}

function playWhoosh() {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const dur = 0.42;
  const size = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    const t = i / size;
    data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.45;
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(500, now);
  filter.frequency.exponentialRampToValueAtTime(2200, now + dur);
  filter.Q.setValueAtTime(2.5, now);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
}

function playBoom(volume = 0.2) {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const dur = 0.65;
  const size = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.22));
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(420 + Math.random() * 180, now);
  filter.frequency.exponentialRampToValueAtTime(65, now + dur);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
}

function spawnSpark(opts) {
  particles.push({
    x: opts.x,
    y: opts.y,
    px: opts.x,
    py: opts.y,
    vx: opts.vx,
    vy: opts.vy,
    size: opts.size || 2.1,
    color: opts.color,
    alpha: 1,
    decay: opts.decay || 0.014,
    gravity: opts.gravity ?? 0.055,
    drag: opts.drag ?? 0.975,
    twinkle: Boolean(opts.twinkle),
    crackle: Boolean(opts.crackle),
    shape: "spark",
  });
}

function explode(x, y, palette = null, typeOverride = null) {
  const pal = palette || FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
  const types = ["chrysanthemum", "willow", "doubleRing", "crackle", "heart"];
  const type = typeOverride || types[Math.floor(Math.random() * types.length)];
  const scale = REDUCED_MOTION ? 0.45 : 1;

  skyFlash = Math.min(0.24, skyFlash + 0.14);

  if (type === "willow") {
    // Pháo Liễu Rủ vàng kim rơi thướt tha cực đặc trưng Giao thừa
    const count = Math.floor(86 * scale);
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const sp = 1.6 + Math.random() * 4.8;
      spawnSpark({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.6,
        size: 1.9 + Math.random() * 1.4,
        color: i % 3 === 0 ? "#fff6d6" : "#f5c768",
        decay: 0.0085 + Math.random() * 0.006,
        gravity: 0.075,
        drag: 0.968,
        twinkle: true,
      });
    }
  } else if (type === "heart") {
    // Pháo hoa hình Trái Tim
    const count = Math.floor(64 * scale);
    for (let i = 0; i < count; i++) {
      const t = (Math.PI * 2 * i) / count;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const sp = 0.23 + Math.random() * 0.04;
      spawnSpark({
        x, y,
        vx: hx * sp,
        vy: hy * sp,
        size: 2.3,
        color: i % 2 === 0 ? "#ff6f91" : "#ffe5ad",
        decay: 0.012 + Math.random() * 0.006,
        gravity: 0.032,
        drag: 0.972,
        twinkle: true,
      });
    }
  } else if (type === "doubleRing") {
    // Pháo 2 vòng đồng tâm
    const outer = Math.floor(56 * scale);
    const inner = Math.floor(32 * scale);
    for (let i = 0; i < outer; i++) {
      const a = (Math.PI * 2 * i) / outer;
      spawnSpark({
        x, y,
        vx: Math.cos(a) * 5.2,
        vy: Math.sin(a) * 5.2,
        size: 2.4,
        color: pal[1],
        decay: 0.013,
        gravity: 0.042,
        drag: 0.972,
      });
    }
    for (let i = 0; i < inner; i++) {
      const a = (Math.PI * 2 * i) / inner;
      spawnSpark({
        x, y,
        vx: Math.cos(a) * 2.7,
        vy: Math.sin(a) * 2.7,
        size: 2.0,
        color: pal[0],
        decay: 0.016,
        gravity: 0.035,
        drag: 0.975,
        twinkle: true,
      });
    }
  } else if (type === "crackle") {
    // Pháo bông lấp lánh nổ tách thêm tia nhỏ lần 2
    const count = Math.floor(66 * scale);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.8 + Math.random() * 5.0;
      spawnSpark({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2.2,
        color: pal[i % pal.length],
        decay: 0.015 + Math.random() * 0.008,
        gravity: 0.05,
        drag: 0.97,
        twinkle: true,
        crackle: i % 3 === 0,
      });
    }
  } else {
    // Pháo Hoa Cúc 2 tầng cổ điển rực rỡ
    const outer = Math.floor(74 * scale);
    const core = Math.floor(28 * scale);
    for (let i = 0; i < outer; i++) {
      const a = (Math.PI * 2 * i) / outer + (Math.random() - 0.5) * 0.12;
      const sp = 2.6 + Math.random() * 3.8;
      spawnSpark({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2.2 + Math.random() * 1.2,
        color: pal[i % 2],
        decay: 0.012 + Math.random() * 0.008,
        gravity: 0.05,
        drag: 0.972,
      });
    }
    for (let i = 0; i < core; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 2.0;
      spawnSpark({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2.0,
        color: pal[2],
        decay: 0.018,
        gravity: 0.03,
        drag: 0.975,
        twinkle: true,
      });
    }
  }

  playBoom(0.18);
  setTimeout(() => playPop(0.08, 1300), 90);
}

function burstRedConfetti(x, y) {
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2.2 + Math.random() * 5.6;
    particles.push({
      x,
      y,
      px: x,
      py: y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.8,
      size: 5 + Math.random() * 5,
      color: i % 3 === 0 ? "#f2c97d" : "#d9262e",
      alpha: 1,
      decay: 0.009 + Math.random() * 0.01,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.18,
      shape: "paper",
    });
  }
}

function launchRocket(tx, ty, typeOverride = null) {
  const startX = tx + (Math.random() - 0.5) * 140;
  const startY = height + 12;
  const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
  const flightFrames = 34 + Math.floor(Math.random() * 14);
  const gravity = 0.16;
  const vx = (tx - startX) / flightFrames;
  const vy = (ty - startY - 0.5 * gravity * flightFrames * flightFrames) / flightFrames;

  rockets.push({
    x: startX,
    y: startY,
    vx,
    vy,
    gravity,
    life: flightFrames,
    palette,
    typeOverride,
    trail: [],
  });
  playWhoosh();
}

// Màn bắn pháo hoa dàn trận rợp trời (quạt ngang + tầng cao + liễu rủ kết màn)
function fireSalvo(count = 7) {
  const fanTypes = ["chrysanthemum", "doubleRing", "willow", "crackle", "heart", "willow", "chrysanthemum"];
  for (let i = 0; i < count; i++) {
    const ratio = count === 1 ? 0.5 : i / (count - 1);
    const tx = width * (0.14 + ratio * 0.72 + (Math.random() - 0.5) * 0.06);
    const ty = height * (0.14 + Math.abs(ratio - 0.5) * 0.22 + Math.random() * 0.08);
    setTimeout(() => {
      launchRocket(tx, ty, fanTypes[i % fanTypes.length]);
    }, i * 190);
  }
}

// Đại tiệc pháo hoa Khai Xuân khi mở cổng sơn mài (3 đợt liên hoàn!)
function fireGrandOpeningShow() {
  // Đợt 1: 4 quả hình chữ V phóng đồng loạt lên trời
  const wave1 = [0.2, 0.4, 0.6, 0.8];
  wave1.forEach((rx, idx) => {
    setTimeout(() => {
      launchRocket(width * rx, height * (idx === 1 || idx === 2 ? 0.18 : 0.28), idx % 2 === 0 ? "chrysanthemum" : "doubleRing");
    }, idx * 140);
  });

  // Đợt 2: 3 quả pháo hoa trái tim & pháo bông lấp lánh
  setTimeout(() => {
    launchRocket(width * 0.3, height * 0.24, "crackle");
    setTimeout(() => launchRocket(width * 0.5, height * 0.16, "heart"), 180);
    setTimeout(() => launchRocket(width * 0.7, height * 0.24, "crackle"), 340);
  }, 950);

  // Đợt 3: Kết màn 3 quả Liễu Rủ vàng kim rợp bầu trời
  setTimeout(() => {
    launchRocket(width * 0.25, height * 0.2, "willow");
    launchRocket(width * 0.5, height * 0.14, "willow");
    launchRocket(width * 0.75, height * 0.2, "willow");
  }, 1900);
}

canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  launchRocket(e.clientX, e.clientY);
});

let frame = 0;
function draw() {
  frame += 1;
  ctx.clearRect(0, 0, width, height);

  // Bụi vàng nhẹ (hiệu ứng thếp vàng)
  for (const d of goldDust) {
    d.y += d.vy;
    if (d.y < -10) {
      d.y = height + 10;
      d.x = Math.random() * width;
    }
    const alpha = 0.22 + (Math.sin(frame * 0.025 + d.phase) + 1) * 0.22;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ffe5ad";
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Cánh hoa Đào / Mai rơi
  const petalColor = currentVibe === "nam" ? "#ffd24d" : "#f7a6b8";
  const centerColor = currentVibe === "nam" ? "#ff8e2b" : "#ffe6a8";

  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    p.y += p.speedY;
    p.x += p.speedX + Math.sin(frame * 0.012 + p.sway) * 0.45;
    p.angle += p.spin;
    if (p.y > height + 20 || p.x < -30 || p.x > width + 30) {
      petals[i] = createPetal(false);
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = petalColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ánh chớp nhẹ trên bầu trời khi pháo tầm cao nổ
  if (skyFlash > 0.004) {
    ctx.fillStyle = `rgba(255, 224, 155, ${skyFlash})`;
    ctx.fillRect(0, 0, width, height);
    skyFlash *= 0.86;
  }

  // Quả pháo bắn vút lên trời có đuôi lửa sáng & tia lửa rơi
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.trail.push({ x: r.x, y: r.y });
    if (r.trail.length > 14) r.trail.shift();

    r.x += r.vx;
    r.y += r.vy;
    r.vy += r.gravity;
    r.life -= 1;

    // Vẽ vệt đuôi lửa sáng dần về đầu quả pháo
    for (let t = 1; t < r.trail.length; t++) {
      const ratio = t / r.trail.length;
      ctx.strokeStyle = r.palette[0];
      ctx.globalAlpha = ratio * 0.85;
      ctx.lineWidth = ratio * 3.4;
      ctx.beginPath();
      ctx.moveTo(r.trail[t - 1].x, r.trail[t - 1].y);
      ctx.lineTo(r.trail[t].x, r.trail[t].y);
      ctx.stroke();
    }

    // Đầu quả pháo phát sáng
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Tia lửa nhỏ rơi từ đuôi quả pháo khi đang bay lên
    if (!REDUCED_MOTION && Math.random() < 0.75) {
      spawnSpark({
        x: r.x,
        y: r.y,
        vx: (Math.random() - 0.5) * 0.9,
        vy: 0.5 + Math.random() * 1.1,
        size: 1.4,
        color: "#ffd88a",
        decay: 0.055,
        gravity: 0.04,
        drag: 0.96,
      });
    }

    if (r.life <= 0) {
      explode(r.x, r.y, r.palette, r.typeOverride);
      rockets.splice(i, 1);
    }
  }

  // Vẽ tia pháo hoa phát sáng (vệt sáng + nhấp nháy + nổ phụ crackle)
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    if (pt.shape === "paper") continue;

    pt.px = pt.x;
    pt.py = pt.y;
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += pt.gravity;
    pt.vx *= pt.drag;
    pt.vy *= pt.drag;
    pt.alpha -= pt.decay;

    if (pt.alpha <= 0) {
      if (pt.crackle) {
        for (let k = 0; k < 5; k++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 0.8 + Math.random() * 1.8;
          spawnSpark({
            x: pt.x, y: pt.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: 1.4,
            color: "#ffffff",
            decay: 0.045,
            gravity: 0.03,
            drag: 0.95,
          });
        }
      }
      particles.splice(i, 1);
      continue;
    }

    const flicker = pt.twinkle && Math.random() < 0.25 ? 0.35 : 1;
    ctx.globalAlpha = Math.max(0, pt.alpha * flicker);
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = pt.size;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pt.px, pt.py);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = Math.max(0, pt.alpha * 0.65 * flicker);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Vẽ mảnh giấy đỏ pháo dây
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    if (pt.shape !== "paper") continue;
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.08;
    pt.vx *= 0.982;
    pt.alpha -= pt.decay;
    if (pt.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    pt.angle += pt.spin;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.angle);
    ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.65);
    ctx.restore();
  }

  requestAnimationFrame(draw);
}
draw();

// ---------- 4. Màn mở đầu: Hình mây trắng chạy 2 chiều (trái -> phải & phải -> trái) làm nổi bật 2 Dê Vàng ----------
const overlay = document.getElementById("opening-overlay");
const openTetBtn = document.getElementById("open-tet-btn");
const sealLabel = document.getElementById("seal-label");
const crackers = Array.from(document.querySelectorAll(".cracker"));
const mistBackCanvas = document.getElementById("mist-back-canvas");
const mistFrontCanvas = document.getElementById("dragon-canvas");
const bctx = mistBackCanvas ? mistBackCanvas.getContext("2d") : null;
const fctx = mistFrontCanvas ? mistFrontCanvas.getContext("2d") : null;

let hasOpened = false;
let backClouds = [];
let frontClouds = [];
let emberSparks = [];
let openingRockets = [];
let openingSparks = [];
let mistWidth = 0;
let mistHeight = 0;

function launchOpeningRocket(tx, ty) {
  const startX = tx + (Math.random() - 0.5) * 110;
  const startY = mistHeight + 10;
  const pal = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
  const life = 28 + Math.floor(Math.random() * 12);
  const gravity = 0.16;
  const vx = (tx - startX) / life;
  const vy = (ty - startY - 0.5 * gravity * life * life) / life;
  openingRockets.push({ x: startX, y: startY, vx, vy, gravity, life, pal, trail: [] });
  playWhoosh();
}

function burstOpeningFirework(x, y, pal) {
  const count = REDUCED_MOTION ? 24 : 58;
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
    const sp = 1.6 + Math.random() * 4.4;
    openingSparks.push({
      x, y, px: x, py: y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 1.8 + Math.random() * 1.6,
      color: pal[i % pal.length],
      alpha: 1,
      decay: 0.014 + Math.random() * 0.01,
    });
  }
  playBoom(0.14);
}

// Bấm bất kỳ đâu trên màn mở đầu (trừ nút bấm) để bắn pháo hoa nở ngay!
if (overlay) {
  overlay.addEventListener("pointerdown", (e) => {
    if (hasOpened) return;
    if (e.target.closest("button")) return;
    ensureAudio();
    launchOpeningRocket(e.clientX, e.clientY);
  });
}

// Pháo hoa tự động nhẹ trên màn mở đầu cho rộn ràng
if (!REDUCED_MOTION) {
  setTimeout(() => {
    if (!hasOpened && mistWidth) {
      launchOpeningRocket(mistWidth * 0.24, mistHeight * 0.22);
      setTimeout(() => !hasOpened && launchOpeningRocket(mistWidth * 0.76, mistHeight * 0.2), 380);
    }
  }, 900);

  setInterval(() => {
    if (hasOpened || document.hidden || !mistWidth) return;
    if (Math.random() < 0.75) {
      const rx = Math.random() < 0.5 ? 0.14 + Math.random() * 0.24 : 0.62 + Math.random() * 0.24;
      launchOpeningRocket(mistWidth * rx, mistHeight * (0.14 + Math.random() * 0.26));
    }
  }, 2600);
}

function createStylizedCloud(dir, opts) {
  return {
    x: Math.random() * (mistWidth + 420) - 210,
    y: mistHeight * (opts.minY + Math.random() * (opts.maxY - opts.minY)),
    scale: opts.minScale + Math.random() * (opts.maxScale - opts.minScale),
    vx: dir * (opts.minSpeed + Math.random() * (opts.maxSpeed - opts.minSpeed)),
    alpha: opts.minAlpha + Math.random() * (opts.maxAlpha - opts.minAlpha),
    phase: Math.random() * Math.PI * 2,
  };
}

function initMist() {
  if (!mistFrontCanvas || !fctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  mistWidth = window.innerWidth;
  mistHeight = window.innerHeight;

  [mistBackCanvas, mistFrontCanvas].forEach((c) => {
    if (!c) return;
    c.width = mistWidth * dpr;
    c.height = mistHeight * dpr;
    c.style.width = `${mistWidth}px`;
    c.style.height = `${mistHeight}px`;
    c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  });

  // Tầng mây trắng rõ dáng phía sau 2 con dê: nửa chạy trái->phải, nửa chạy phải->trái
  const backCount = REDUCED_MOTION ? 8 : 16;
  backClouds = Array.from({ length: backCount }, (_, i) =>
    createStylizedCloud(i % 2 === 0 ? 1 : -1, {
      minY: 0.14, maxY: 0.84,
      minScale: 0.75, maxScale: 1.45,
      minSpeed: 0.45, maxSpeed: 1.05,
      minAlpha: 0.24, maxAlpha: 0.42,
    })
  );

  // Tầng mây trắng sát mép dưới (dưới chân dê, KHÔNG che mờ thân dê!) chạy đối chiều 2 bên
  const frontCount = REDUCED_MOTION ? 6 : 12;
  frontClouds = Array.from({ length: frontCount }, (_, i) =>
    createStylizedCloud(i % 2 === 0 ? 1 : -1, {
      minY: 0.83, maxY: 0.99,
      minScale: 0.95, maxScale: 1.75,
      minSpeed: 0.8, maxSpeed: 1.55,
      minAlpha: 0.42, maxAlpha: 0.68,
    })
  );
}

if (mistFrontCanvas && fctx) {
  window.addEventListener("resize", initMist);
  initMist();
}

// Vẽ 1 đám mây trắng rõ dáng (hình mây bồng bềnh có viền sáng ánh kim nhẹ)
function drawCloudShape(targetCtx, c, frameIdx) {
  const bob = Math.sin(frameIdx * 0.014 + c.phase) * 5;
  const s = c.scale;

  targetCtx.save();
  targetCtx.translate(c.x, c.y + bob);
  targetCtx.scale(s, s);
  targetCtx.globalAlpha = c.alpha;

  // Thân mây trắng bồng bềnh nhiều múi rõ hình
  const grad = targetCtx.createLinearGradient(0, -48, 0, 28);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.65, "#f7f1ea");
  grad.addColorStop(1, "rgba(255, 240, 224, 0.25)");
  targetCtx.fillStyle = grad;

  targetCtx.beginPath();
  targetCtx.moveTo(-112, 18);
  targetCtx.bezierCurveTo(-132, 18, -134, -8, -106, -12);
  targetCtx.bezierCurveTo(-102, -34, -74, -44, -52, -30);
  targetCtx.bezierCurveTo(-40, -56, 2, -62, 22, -38);
  targetCtx.bezierCurveTo(44, -54, 82, -42, 86, -16);
  targetCtx.bezierCurveTo(118, -14, 126, 18, 98, 18);
  targetCtx.closePath();
  targetCtx.fill();

  // Viền sáng vàng kem nhẹ trên đỉnh mây để hòa tông sơn mài Tết
  targetCtx.strokeStyle = "rgba(255, 242, 212, 0.55)";
  targetCtx.lineWidth = 1.4;
  targetCtx.stroke();

  // Đuôi mây cuộn mềm phía dưới
  targetCtx.globalAlpha = c.alpha * 0.45;
  targetCtx.fillStyle = "#ffffff";
  targetCtx.beginPath();
  targetCtx.ellipse(-18, 18, 92, 12, 0, 0, Math.PI * 2);
  targetCtx.fill();

  targetCtx.restore();
}

function updateAndDrawClouds(targetCtx, list, frameIdx) {
  if (!targetCtx) return;
  for (const c of list) {
    c.x += REDUCED_MOTION ? c.vx * 0.2 : c.vx;
    const margin = 175 * c.scale;
    if (c.vx > 0 && c.x - margin > mistWidth + 40) c.x = -margin - 20;
    if (c.vx < 0 && c.x + margin < -40) c.x = mistWidth + margin + 20;
    drawCloudShape(targetCtx, c, frameIdx);
  }
}

let mistFrame = 0;
function drawOpeningMist() {
  if (!mistFrontCanvas || !fctx) return;
  if (hasOpened && emberSparks.length === 0 && openingRockets.length === 0 && openingSparks.length === 0) return;

  mistFrame += 1;
  if (bctx) bctx.clearRect(0, 0, mistWidth, mistHeight);
  fctx.clearRect(0, 0, mistWidth, mistHeight);

  if (!hasOpened) {
    // 1. Vẽ tầng hình mây trắng chạy 2 chiều phía sau 2 con dê
    updateAndDrawClouds(bctx, backClouds, mistFrame);

    // 2. Vầng tối đỏ sơn mài nhẹ sau lưng 2 con dê giúp thân dê vàng nổi bật hẳn lên trên mây trắng
    if (bctx) {
      const leftX = Math.max(mistWidth * 0.17, mistWidth * 0.5 - 350);
      const rightX = Math.min(mistWidth * 0.83, mistWidth * 0.5 + 350);
      const goatY = mistHeight * 0.49;
      [leftX, rightX].forEach((gx) => {
        const spot = bctx.createRadialGradient(gx, goatY, 20, gx, goatY, 230);
        spot.addColorStop(0, "rgba(44, 6, 11, 0.72)");
        spot.addColorStop(0.65, "rgba(44, 6, 11, 0.28)");
        spot.addColorStop(1, "rgba(44, 6, 11, 0)");
        bctx.fillStyle = spot;
        bctx.beginPath();
        bctx.arc(gx, goatY, 230, 0, Math.PI * 2);
        bctx.fill();
      });
    }

    // 3. Vẽ tầng hình mây trắng chạy đối chiều sát mép dưới (dưới chân dê)
    updateAndDrawClouds(fctx, frontClouds, mistFrame * 1.2);

    // 4. Bụi ánh kim vàng lấp lánh bay lên
    if (!REDUCED_MOTION) {
      for (let k = 0; k < 2; k++) {
        emberSparks.push({
          x: Math.random() * mistWidth,
          y: mistHeight * (0.25 + Math.random() * 0.75),
          vx: (Math.random() - 0.5) * 0.65,
          vy: -0.45 - Math.random() * 0.9,
          r: 1.2 + Math.random() * 2.1,
          alpha: 0.95,
          color: Math.random() > 0.35 ? "#fff4cc" : "#f2c97d",
        });
      }
    }
  }

  // Vẽ pháo hoa tương tác ngay trên màn mở đầu
  fctx.save();
  fctx.globalCompositeOperation = "lighter";
  for (let i = openingRockets.length - 1; i >= 0; i--) {
    const r = openingRockets[i];
    r.trail.push({ x: r.x, y: r.y });
    if (r.trail.length > 12) r.trail.shift();
    r.x += r.vx;
    r.y += r.vy;
    r.vy += r.gravity;
    r.life -= 1;

    for (let t = 1; t < r.trail.length; t++) {
      const ratio = t / r.trail.length;
      fctx.strokeStyle = r.pal[0];
      fctx.globalAlpha = ratio * 0.85;
      fctx.lineWidth = ratio * 3;
      fctx.beginPath();
      fctx.moveTo(r.trail[t - 1].x, r.trail[t - 1].y);
      fctx.lineTo(r.trail[t].x, r.trail[t].y);
      fctx.stroke();
    }
    fctx.globalAlpha = 1;
    fctx.fillStyle = "#ffffff";
    fctx.beginPath();
    fctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
    fctx.fill();

    if (r.life <= 0) {
      burstOpeningFirework(r.x, r.y, r.pal);
      openingRockets.splice(i, 1);
    }
  }

  for (let i = openingSparks.length - 1; i >= 0; i--) {
    const sp = openingSparks[i];
    sp.px = sp.x;
    sp.py = sp.y;
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.vy += 0.055;
    sp.vx *= 0.972;
    sp.vy *= 0.972;
    sp.alpha -= hasOpened ? 0.05 : sp.decay;
    if (sp.alpha <= 0) {
      openingSparks.splice(i, 1);
      continue;
    }
    fctx.globalAlpha = Math.max(0, sp.alpha);
    fctx.strokeStyle = sp.color;
    fctx.lineWidth = sp.size;
    fctx.lineCap = "round";
    fctx.beginPath();
    fctx.moveTo(sp.px, sp.py);
    fctx.lineTo(sp.x, sp.y);
    fctx.stroke();
  }
  fctx.restore();

  for (let i = emberSparks.length - 1; i >= 0; i--) {
    const sp = emberSparks[i];
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.alpha -= hasOpened ? 0.05 : 0.013;
    if (sp.alpha <= 0) {
      emberSparks.splice(i, 1);
      continue;
    }
    fctx.globalAlpha = sp.alpha;
    fctx.fillStyle = sp.color;
    fctx.beginPath();
    fctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    fctx.fill();
  }
  fctx.globalAlpha = 1;

  requestAnimationFrame(drawOpeningMist);
}

drawOpeningMist();

function openExperience() {
  if (hasOpened) return;
  hasOpened = true;
  ensureAudio();
  overlay.classList.add("is-firing");
  sealLabel.textContent = "Đang khai xuân...";

  const ordered = [...crackers].reverse();
  ordered.forEach((el, idx) => {
    setTimeout(() => {
      el.classList.add("is-lit");
      playPop(0.16, 1250 + idx * 90);
      const rect = el.getBoundingClientRect();
      burstRedConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }, idx * 130);
  });

  setTimeout(() => {
    overlay.classList.add("is-opened");
    document.body.classList.remove("is-locked");
    playChime(587);
    fireGrandOpeningShow();
    burstRedConfetti(width * 0.5, height * 0.35);
  }, ordered.length * 130 + 300);
}

openTetBtn.addEventListener("click", openExperience);

// ---------- 5. Đổi sắc Đào Bắc / Mai Nam & Âm thanh ----------
const vibeBtns = document.querySelectorAll(".vibe-btn");
function applyVibe(vibe) {
  currentVibe = vibe === "nam" ? "nam" : "bac";
  document.documentElement.setAttribute("data-vibe", currentVibe);
  vibeBtns.forEach((btn) => {
    const active = btn.dataset.setVibe === currentVibe;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  updateSharePreview();
}

vibeBtns.forEach((btn) => btn.addEventListener("click", () => applyVibe(btn.dataset.setVibe)));

const soundToggle = document.getElementById("sound-toggle");
soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.textContent = soundEnabled ? "Âm thanh: Bật" : "Âm thanh: Tắt";
  if (soundEnabled) {
    ensureAudio();
    playChime(660);
  }
});

document.getElementById("burst-fireworks-btn").addEventListener("click", () => {
  ensureAudio();
  fireSalvo(7);
});

if (!REDUCED_MOTION) {
  setInterval(() => {
    if (!hasOpened || document.hidden) return;
    if (Math.random() < 0.55) {
      launchRocket(width * (0.16 + Math.random() * 0.68), height * (0.14 + Math.random() * 0.32));
    }
  }, 3400);
}

// ---------- 6. Đồng hồ đếm ngược tới 2027 ----------
const TARGET_TIME = new Date("2027-01-01T00:00:00+07:00").getTime();
const cdDays = document.getElementById("cd-days");
const cdHours = document.getElementById("cd-hours");
const cdMinutes = document.getElementById("cd-minutes");
const cdSeconds = document.getElementById("cd-seconds");
const countdownEl = document.getElementById("countdown");
const celebrateBanner = document.getElementById("celebrate-banner");

function pad(n) { return String(n).padStart(2, "0"); }

function updateCountdown() {
  const diff = TARGET_TIME - Date.now();
  if (diff <= 0) {
    countdownEl.hidden = true;
    celebrateBanner.hidden = false;
    return;
  }
  cdDays.textContent = pad(Math.floor(diff / 86400000));
  cdHours.textContent = pad(Math.floor((diff / 3600000) % 24));
  cdMinutes.textContent = pad(Math.floor((diff / 60000) % 60));
  cdSeconds.textContent = pad(Math.floor((diff / 1000) % 60));
}
updateCountdown();
setInterval(updateCountdown, 1000);

// ---------- 7. Chế độ gửi chung cho tất cả mọi người (vẫn hỗ trợ ?to= nếu muốn) ----------
const openingName = document.getElementById("opening-name");
const friendNameDisplay = document.getElementById("friend-name-display");
const heroKicker = document.getElementById("hero-kicker");

function setFriendName(raw) {
  const clean = raw.trim();
  if (!clean) {
    openingName.textContent = "Chúc Mừng Năm Mới";
    friendNameDisplay.textContent = "bạn";
    heroKicker.textContent = "Cung chúc tân xuân • An khang thịnh vượng";
    return;
  }
  openingName.textContent = clean;
  friendNameDisplay.textContent = clean;
  heroKicker.textContent = `Cung chúc tân xuân • Gửi ${clean}`;
}

const params = new URLSearchParams(window.location.search);
if (params.get("to")) setFriendName(params.get("to"));
if (params.get("vibe")) applyVibe(params.get("vibe"));

// ---------- 8. Ví Xu Lộc dùng chung cho Hội Chợ Tết ----------
const WALLET_KEY = "tet_2027_xu_loc";
const walletEl = document.getElementById("wallet-balance");
const refillBtn = document.getElementById("bc-refill-btn");

function loadWallet() {
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    if (raw === null) return 1000;
    const val = Number(raw);
    return Number.isFinite(val) && val >= 0 ? val : 1000;
  } catch {
    return 1000;
  }
}

let wallet = loadWallet();

function updateWallet(next) {
  wallet = Math.max(0, Math.floor(next));
  walletEl.textContent = wallet.toLocaleString("vi-VN");
  try {
    localStorage.setItem(WALLET_KEY, String(wallet));
  } catch {
    // Bỏ qua nếu không lưu được
  }
  const totalBets = Object.values(bcBets).reduce((s, v) => s + v, 0);
  refillBtn.hidden = wallet > 0 || totalBets > 0;
}

// ---------- 9. Chuyển Tab Hội Chợ Tết ----------
const gameTabs = document.querySelectorAll(".game-tab");
const gamePanes = document.querySelectorAll(".game-pane");

gameTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;
    gameTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    gamePanes.forEach((pane) => {
      const show = pane.id === `pane-${target}`;
      pane.hidden = !show;
      pane.classList.toggle("is-active", show);
    });
  });
});

// ---------- 10. GAME 1: BẦU CUA TÔM CÁ ----------
const BC_SYMBOLS = [
  { id: "nai", name: "Nai", emoji: "🦌" },
  { id: "bau", name: "Bầu", emoji: "🍐" },
  { id: "ga", name: "Gà", emoji: "🐓" },
  { id: "ca", name: "Cá", emoji: "🐟" },
  { id: "cua", name: "Cua", emoji: "🦀" },
  { id: "tom", name: "Tôm", emoji: "🦐" },
];

const bcBets = { nai: 0, bau: 0, ga: 0, ca: 0, cua: 0, tom: 0 };
let selectedChip = 50;
let isRolling = false;

const bcPlate = document.getElementById("bc-plate");
const bcDiceRow = document.getElementById("bc-dice-row");
const bcMessage = document.getElementById("bc-message");
const bcCells = document.querySelectorAll(".bc-cell");
const chipBtns = document.querySelectorAll(".chip-btn");
const bcRollBtn = document.getElementById("bc-roll-btn");
const bcClearBtn = document.getElementById("bc-clear-btn");

function renderBcBoard() {
  bcCells.forEach((cell) => {
    const sym = cell.dataset.symbol;
    const amt = bcBets[sym];
    const badge = cell.querySelector(".bc-bet-badge");
    cell.classList.toggle("has-bet", amt > 0);
    badge.textContent = amt > 0 ? amt.toLocaleString("vi-VN") : "";
    badge.classList.toggle("is-visible", amt > 0);
  });
}

chipBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    chipBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    selectedChip = btn.dataset.chip === "all" ? "all" : Number(btn.dataset.chip);
  });
});

bcCells.forEach((cell) => {
  cell.addEventListener("click", () => {
    if (isRolling) return;
    ensureAudio();
    const sym = cell.dataset.symbol;
    const stake = selectedChip === "all" ? wallet : Math.min(selectedChip, wallet);
    if (stake <= 0) {
      bcMessage.textContent = "Hết Xu Lộc rồi! Bấm 'Xin thêm 500 Xu' hoặc qua Hái Lộc Lì Xì kiếm thêm nhé.";
      refillBtn.hidden = false;
      return;
    }
    bcBets[sym] += stake;
    updateWallet(wallet - stake);
    renderBcBoard();
    playPop(0.06, 1500);
    bcMessage.textContent = `Đã đặt thêm ${stake.toLocaleString("vi-VN")} Xu vào ô ${BC_SYMBOLS.find((s) => s.id === sym).name}.`;
  });
});

bcClearBtn.addEventListener("click", () => {
  if (isRolling) return;
  const refund = Object.values(bcBets).reduce((s, v) => s + v, 0);
  if (refund === 0) return;
  Object.keys(bcBets).forEach((k) => { bcBets[k] = 0; });
  updateWallet(wallet + refund);
  renderBcBoard();
  bcCells.forEach((c) => c.classList.remove("is-winner"));
  bcMessage.textContent = "Đã thu lại toàn bộ cược. Chọn ô mới nhé!";
});

refillBtn.addEventListener("click", () => {
  updateWallet(wallet + 500);
  bcMessage.textContent = "Quân vừa lì xì thêm 500 Xu Lộc! Chơi tiếp nào 😄";
  playChime(740);
});

bcRollBtn.addEventListener("click", () => {
  if (isRolling) return;
  const totalBet = Object.values(bcBets).reduce((s, v) => s + v, 0);
  if (totalBet === 0) {
    bcMessage.textContent = "Bạn hãy bấm vào ít nhất 1 linh vật để đặt Xu trước khi xóc nhé!";
    return;
  }

  isRolling = true;
  ensureAudio();
  bcCells.forEach((c) => c.classList.remove("is-winner"));
  bcPlate.classList.add("is-shaking");
  bcMessage.textContent = "Đang xóc đĩa... cầu mong ra đúng con mình chọn!";

  // Tiếng xóc nhẹ
  playPop(0.09, 1300);
  setTimeout(() => playPop(0.09, 1450), 220);
  setTimeout(() => playPop(0.09, 1250), 440);

  setTimeout(() => {
    const rolled = Array.from({ length: 3 }, () => BC_SYMBOLS[Math.floor(Math.random() * BC_SYMBOLS.length)]);
    bcDiceRow.innerHTML = rolled.map((r) => `<span class="bc-die" title="${r.name}">${r.emoji}</span>`).join("");
    bcPlate.classList.remove("is-shaking");

    const counts = {};
    rolled.forEach((r) => { counts[r.id] = (counts[r.id] || 0) + 1; });

    let payout = 0;
    Object.entries(bcBets).forEach(([sym, bet]) => {
      if (bet > 0 && counts[sym]) {
        // Trả gốc + thưởng theo số lần xuất hiện
        payout += bet * (counts[sym] + 1);
      }
    });

    bcCells.forEach((c) => {
      if (counts[c.dataset.symbol]) c.classList.add("is-winner");
    });

    Object.keys(bcBets).forEach((k) => { bcBets[k] = 0; });
    updateWallet(wallet + payout);
    renderBcBoard();

    const names = rolled.map((r) => r.name).join(" • ");
    const net = payout - totalBet;
    if (payout > 0) {
      bcMessage.textContent = `Ra ${names}! Bạn nhận ${payout.toLocaleString("vi-VN")} Xu (${net >= 0 ? "+" : ""}${net.toLocaleString("vi-VN")} Xu).`;
      playChime(784);
      burstRedConfetti(width * 0.5, height * 0.45);
      if (net >= 200) fireSalvo(2);
    } else {
      bcMessage.textContent = `Ra ${names}! Ván này chưa trúng, làm lại ván nữa lấy hên nhé!`;
    }

    isRolling = false;
  }, 900);
});

updateWallet(wallet);

// ---------- 11. GAME 2: LẮC ỐNG XĂM ĐẦU NĂM ----------
const XAM_LIST = [
  { rank: "Thượng Thượng", title: "Đại Cát — Tâm An Vạn Sự Lành", desc: "Năm 2027 lòng bạn nhẹ tênh hơn hẳn: chuyện nên tới sẽ tới, chuyện cũ cũng tự yên." },
  { rank: "Đại Lộc", title: "Ví Dày Bất Ngờ", desc: "Đường tài lộc năm nay sáng rực — nhớ khao hội bạn một ly trà sữa đầu năm lấy vía nhé!" },
  { rank: "Cát Tường", title: "Ngủ Ngon Bớt Nghĩ", desc: "Bỏ lại những đêm thức khuya overthinking ở 2026. Sang 2027 cứ ăn ngon, ngủ kỹ, yêu đời trước tiên." },
  { rank: "Thượng Cát", title: "Học Đâu Trúng Đó", desc: "Mọi nỗ lực âm thầm của bạn suốt năm qua sắp ra quả ngọt cực xứng đáng rồi đó." },
  { rank: "Hồng Vận", title: "Tình Bạn Bền Lâu", desc: "Quanh bạn luôn có những người bạn lầy lội nhưng thật lòng, gọi phát là có mặt." },
  { rank: "Bình An", title: "Thuận Buồm Xuôi Gió", desc: "Ít drama hơn, nhiều tiếng cười hơn, mỗi ngày đều có một niềm vui nho nhỏ." },
  { rank: "Duyên Lành", title: "Gặp Đúng Người Đúng Lúc", desc: "Không cần vội chờ ai — người thật lòng với bạn sẽ tự bước tới đúng thời điểm đẹp nhất." },
];

const shakeXamBtn = document.getElementById("shake-xam-btn");
const xamTube = document.getElementById("xam-tube");
const popStick = document.getElementById("pop-stick");
const fortuneSlip = document.getElementById("fortune-slip");
const fortuneRank = document.getElementById("fortune-rank");
const fortuneHeading = document.getElementById("fortune-heading");
const fortuneDesc = document.getElementById("fortune-desc");
let lastXamIdx = -1;
let isShakingXam = false;

shakeXamBtn.addEventListener("click", () => {
  if (isShakingXam) return;
  isShakingXam = true;
  ensureAudio();
  xamTube.classList.remove("is-shaking");
  popStick.classList.remove("is-popped");
  void xamTube.offsetWidth;
  xamTube.classList.add("is-shaking");
  playPop(0.08, 1600);

  let idx = Math.floor(Math.random() * XAM_LIST.length);
  if (idx === lastXamIdx) idx = (idx + 1) % XAM_LIST.length;
  lastXamIdx = idx;

  fortuneSlip.classList.add("is-updating");
  setTimeout(() => {
    popStick.classList.add("is-popped");
    const picked = XAM_LIST[idx];
    fortuneRank.textContent = picked.rank;
    fortuneHeading.textContent = picked.title;
    fortuneDesc.textContent = picked.desc;
    fortuneSlip.classList.remove("is-updating");
    playChime(660);
    launchRocket(width * (0.3 + Math.random() * 0.4), height * 0.24);
    isShakingXam = false;
  }, 520);
});

// ---------- 12. GAME 3: HÁI LỘC LÌ XÌ MAY MẮN ----------
const LIXI_POOL = [
  { title: "+300 Xu Lộc", note: "Cộng thẳng vào ví để chơi Bầu Cua lấy hên!", xu: 300 },
  { title: "+500 Xu Lộc", note: "Lộc lớn đầu năm, chúc năm mới phát tài!", xu: 500 },
  { title: "Vía Bình An", note: "Chúc năm 2027 luôn nhẹ lòng, khỏe mạnh và hanh thông.", xu: 150 },
  { title: "Vía Hanh Thông", note: "Học hành, công việc đều thuận buồm xuôi gió!", xu: 250 },
  { title: "+200 Xu Lộc", note: "Lộc nhỏ mà vui, cả năm suôn sẻ như ý!", xu: 200 },
  { title: "Lời Chúc Đặc Biệt", note: "Chúc bạn 2027 luôn cười rạng rỡ và thật nhiều niềm vui.", xu: 200 },
];

const lixiGrid = document.getElementById("lixi-grid");
const lixiStatus = document.getElementById("lixi-status");
const lixiResetBtn = document.getElementById("lixi-reset-btn");
const SEAL_WORDS = ["Phúc", "Lộc", "Thọ", "An", "Khang", "Tài"];

function setupLixiGame() {
  const shuffled = [...LIXI_POOL].sort(() => Math.random() - 0.5);
  lixiGrid.innerHTML = "";
  let openedCount = 0;

  shuffled.forEach((prize, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-lixi";
    btn.innerHTML = `
      <span class="mini-lixi-seal">${SEAL_WORDS[i]}</span>
      <span class="mini-lixi-sub">Mở bao số ${i + 1}</span>
    `;

    btn.addEventListener("click", () => {
      if (btn.classList.contains("is-revealed")) return;
      ensureAudio();
      btn.classList.add("is-revealed");
      btn.innerHTML = `
        <span class="mini-lixi-prize">${prize.title}</span>
        <span class="mini-lixi-note">${prize.note}</span>
      `;
      openedCount += 1;
      if (prize.xu) updateWallet(wallet + prize.xu);
      playChime(700 + openedCount * 40);
      burstRedConfetti(width * 0.5, height * 0.5);
      lixiStatus.textContent = `Bạn vừa mở được "${prize.title}" (+${prize.xu} Xu Lộc vào ví)!`;
    });

    lixiGrid.appendChild(btn);
  });
}

lixiResetBtn.addEventListener("click", () => {
  setupLixiGame();
  lixiStatus.textContent = "Đã bày bộ 6 bao lì xì mới! Chọn ngay một bao lấy hên nhé.";
});

setupLixiGame();

// ---------- 13. Cành hoa treo thẻ liễn điều ước ----------
const WISH_KEY = "tet_2027_wish_tags";
const wishForm = document.getElementById("wish-form");
const wishInput = document.getElementById("wish-input");
const wishTags = document.getElementById("wish-tags");

function loadWishes() {
  try {
    const raw = localStorage.getItem(WISH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveWishes(list) {
  try {
    localStorage.setItem(WISH_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua
  }
}

function renderWishTags() {
  const list = loadWishes();
  wishTags.innerHTML = "";
  if (list.length === 0) {
    const p = document.createElement("p");
    p.className = "wish-empty";
    p.textContent = "Chưa có thẻ liễn nào — viết điều ước đầu tiên để treo lên cành hoa nhé.";
    wishTags.appendChild(p);
    return;
  }
  for (const text of list) {
    const tag = document.createElement("div");
    tag.className = "wish-tag";
    tag.textContent = text;
    wishTags.appendChild(tag);
  }
}

wishForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = wishInput.value.trim();
  if (!text) return;
  const next = [text, ...loadWishes()].slice(0, 10);
  saveWishes(next);
  renderWishTags();
  wishInput.value = "";
  ensureAudio();
  playChime(660);
  burstRedConfetti(width * 0.5, height * 0.6);
  launchRocket(width * (0.25 + Math.random() * 0.5), height * 0.22);
});

renderWishTags();

// ---------- 14. Gửi lời chúc đầu năm cho Guân (qua Web3Forms API — ẩn email thật) ----------
const GUAN_WISH_KEY = "tet_2027_wishes_for_guan";
const WEB3FORMS_URL = "https://api.web3forms.com/submit";
const WEB3FORMS_KEY = "ac81431d-329d-465e-a3b9-3f30d9656249";
const guanWishForm = document.getElementById("guan-wish-form");
const guanSenderInput = document.getElementById("guan-sender-input");
const guanMessageInput = document.getElementById("guan-message-input");
const guanSubmitBtn = document.getElementById("guan-submit-btn");
const guanWishFeedback = document.getElementById("guan-wish-feedback");
const guanWishWall = document.getElementById("guan-wish-wall");
const quickChips = document.querySelectorAll(".quick-chip");

function loadGuanWishes() {
  try {
    const raw = localStorage.getItem(GUAN_WISH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveGuanWishes(list) {
  try {
    localStorage.setItem(GUAN_WISH_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua
  }
}

function renderGuanWishes() {
  if (!guanWishWall) return;
  const list = loadGuanWishes();
  guanWishWall.innerHTML = "";
  for (const item of list) {
    const card = document.createElement("article");
    card.className = "guan-wish-card";

    const meta = document.createElement("div");
    meta.className = "guan-wish-meta";
    meta.innerHTML = `<strong>Từ ${escapeHtml(item.sender)}</strong><span>${escapeHtml(item.time)}</span>`;

    const body = document.createElement("p");
    body.className = "guan-wish-text";
    body.textContent = item.message;

    card.append(meta, body);
    guanWishWall.appendChild(card);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

quickChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    guanMessageInput.value = chip.dataset.quick || "";
    guanMessageInput.focus();
  });
});

if (guanWishForm) {
  guanWishForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const sender = guanSenderInput.value.trim();
    const message = guanMessageInput.value.trim();
    if (!sender || !message) return;

    const originalText = guanSubmitBtn.textContent;
    guanSubmitBtn.disabled = true;
    guanSubmitBtn.textContent = "Đang gửi tới Guân...";
    guanWishFeedback.textContent = "";

    const now = new Date();
    const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const timeSec = `${time}:${pad(now.getSeconds())}`;

    try {
      const formData = new FormData();
      formData.append("access_key", WEB3FORMS_KEY);
      formData.append("subject", `Loi chuc Tet 2027 tu ${sender} (${timeSec})`);
      formData.append("from_name", "Web Tet 2027");
      formData.append("name", sender);
      formData.append("message", message);
      formData.append("time", `${timeSec} - Xuan Dinh Mui 2027`);

      const res = await fetch(WEB3FORMS_URL, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || `HTTP ${res.status}`);
      }

      const next = [{ sender, message, time }, ...loadGuanWishes()].slice(0, 12);
      saveGuanWishes(next);
      renderGuanWishes();
      guanMessageInput.value = "";
      guanWishFeedback.textContent = `Guân đã nhận được lời chúc của ${sender} rồi! Cảm ơn bạn nhiều nha 💛`;
      ensureAudio();
      playChime(740);
      burstRedConfetti(width * 0.5, height * 0.55);
      fireSalvo(4);
    } catch {
      guanWishFeedback.textContent = "Chưa gửi được rồi, bạn kiểm tra mạng rồi bấm gửi lại giúp Guân nhé!";
    } finally {
      guanSubmitBtn.disabled = false;
      guanSubmitBtn.textContent = originalText;
    }
  });
}

renderGuanWishes();

const copyLinkBtn = document.getElementById("copy-link-btn");
function updateSharePreview() {
  // Giữ hàm rỗng tương thích khi đổi vibe Đào Bắc / Mai Nam
}

if (copyLinkBtn) {
  copyLinkBtn.addEventListener("click", async () => {
    const base = window.location.href.split("?")[0].split("#")[0];
    try {
      await navigator.clipboard.writeText(base);
      copyLinkBtn.textContent = "Đã copy link!";
    } catch {
      copyLinkBtn.textContent = "Copy từ thanh địa chỉ";
    }
    setTimeout(() => {
      copyLinkBtn.textContent = "Copy link web";
    }, 2000);
  });
}
