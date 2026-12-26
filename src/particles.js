const PETAL_COLORS = ['#FFFFFF', '#D9EEFF', '#A9D8FF', '#78B7F2', '#B8C9F5', '#638FCB'];
const TULIP_FIELD_COLORS = ['#FFFFFF', '#D9EEFF', '#A9D8FF', '#78B7F2', '#B8C9F5', '#638FCB'];
const MAX_LIVE_PETALS = 220;

export class AmbientCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.mode = 'idle';
    this.time = 0;
    this.startTime = null;

    this.showFireflies = false;
    this.fireflyAlpha = 0;
    this.prefersReducedMotion = false;
    this.gardenStartTime = null;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.width = this.canvas.width;
    this.height = this.canvas.height;
  }

  spawnSparkles(x, y) {
    for (let i = 0; i < 60; i++) {
      this.particles.push({
        type: 'sparkle',
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() * -8) - 2,
        life: 1,
        decay: Math.random() * 0.02 + 0.01,
        color: `hsl(${40 + Math.random() * 20}, 100%, 70%)`,
        size: Math.random() * 3 + 1
      });
    }
  }

  startGarden(prefersReducedMotion) {
    this.mode = 'garden';
    this.prefersReducedMotion = prefersReducedMotion;
    this.gardenStartTime = this.time || performance.now();

    // Distant, densely-scattered tulip field rendered on canvas for depth &
    // volume without the DOM cost of thousands of elements.
    this.groundTop = this.height * 0.22; // top of the 78% ground band
    this.tulipField = [];
    const FIELD_COUNT = prefersReducedMotion ? 0 : 260;
    for (let i = 0; i < FIELD_COUNT; i++) {
      const fx = Math.random();
      const fy = Math.random(); // 0 = far (top of ground), 1 = near (bottom)
      const dist = Math.hypot(fx - 0.5, fy - 0.5);
      this.tulipField.push({
        x: fx,
        y: fy,
        size: 3 + fy * 7,
        alpha: 0.4 + fy * 0.5,
        color: TULIP_FIELD_COLORS[Math.floor(Math.random() * TULIP_FIELD_COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        swaySpeed: 0.6 + Math.random() * 0.6,
        appearAt: 250 + dist * 9000 + Math.random() * 500,
        bornAlpha: 0
      });
    }

    this.fireflies = [];
    if (!prefersReducedMotion) {
      for (let i = 0; i < 24; i++) {
        this.fireflies.push({
          x: Math.random() * this.width,
          y: this.height - Math.random() * (this.height * 0.6),
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          offset: Math.random() * Math.PI * 2
        });
      }
    }
  }

  spawnPetal() {
    if (this.mode !== 'garden' || this.prefersReducedMotion) return;
    let liveCount = 0;
    for (const p of this.particles) if (p.type === 'petal') liveCount++;
    if (liveCount >= MAX_LIVE_PETALS) return;

    this.particles.push({
      type: 'petal',
      x: Math.random() * this.width,
      y: -20,
      vx: (Math.random() - 0.5) * 1.2 + 0.4,
      vy: Math.random() * 0.6 + 0.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.05,
      size: Math.random() * 0.5 + 0.5,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
    });
  }

  loop(timestamp) {
    if (this.startTime === null) this.startTime = timestamp;
    this.time = timestamp;
    const gardenElapsed = this.gardenStartTime !== null ? timestamp - this.gardenStartTime : 0;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Distant tulip field
    if (this.mode === 'garden' && this.tulipField) {
      this.ctx.save();
      for (const t of this.tulipField) {
        if (gardenElapsed < t.appearAt) continue;
        t.bornAlpha = Math.min(1, t.bornAlpha + 0.02);
        const sway = Math.sin(this.time * 0.0006 * t.swaySpeed + t.phase) * (t.size * 0.5);
        const px = t.x * this.width;
        const py = this.groundTop + t.y * (this.height - this.groundTop);

        this.ctx.globalAlpha = t.alpha * t.bornAlpha;
        // stem
        this.ctx.strokeStyle = '#789C83';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(px, py + t.size * 1.4);
        this.ctx.lineTo(px + sway * 0.3, py);
        this.ctx.stroke();
        // bloom
        this.ctx.fillStyle = t.color;
        this.ctx.beginPath();
        const petals = 5;
        for (let j = 0; j < petals; j++) {
          const a = (j / petals) * Math.PI * 2;
          this.ctx.ellipse(px + sway + Math.cos(a) * t.size * 0.38, py - t.size * 0.3 + Math.sin(a) * t.size * 0.38, t.size * 0.34, t.size * 0.48, a, 0, Math.PI * 2);
        }
        this.ctx.fill();
        this.ctx.fillStyle = '#F4E8B4';
        this.ctx.beginPath();
        this.ctx.arc(px + sway, py - t.size * 0.3, Math.max(0.6, t.size * 0.18), 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.restore();
    }

    // Fireflies (soft warm white)
    if (this.showFireflies && this.fireflyAlpha > 0 && !this.prefersReducedMotion) {
      this.ctx.save();
      for (let ff of this.fireflies) {
        ff.x += ff.vx;
        ff.y += ff.vy;
        if (ff.x < 0 || ff.x > this.width) ff.vx *= -1;
        if (ff.y < this.height * 0.3 || ff.y > this.height) ff.vy *= -1;
        ff.vx += (Math.random() - 0.5) * 0.08;
        ff.vy += (Math.random() - 0.5) * 0.08;
        ff.vx = Math.max(-0.8, Math.min(0.8, ff.vx));
        ff.vy = Math.max(-0.8, Math.min(0.8, ff.vy));

        const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.002 + ff.offset);
        this.ctx.globalAlpha = this.fireflyAlpha * pulse * 0.9;
        this.ctx.fillStyle = '#FFF6E0';
        this.ctx.shadowBlur = 12;
        this.ctx.shadowColor = '#FFF6E0';

        this.ctx.beginPath();
        this.ctx.arc(ff.x, ff.y, 2, 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.restore();
    }

    // Particles (sparkles + falling petals)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let p = this.particles[i];
      if (p.type === 'sparkle') {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1; // gravity
        p.life -= p.decay;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        this.ctx.globalAlpha = p.life;
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      } else if (p.type === 'petal') {
        p.x += p.vx + Math.sin(this.time * 0.001 + p.y * 0.01) * 0.5;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > this.height + 20) {
          this.particles.splice(i, 1);
          continue;
        }

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.scale(p.size, p.size);
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = 0.85;

        // Draw petal shape
        this.ctx.beginPath();
        this.ctx.moveTo(0, -10);
        this.ctx.bezierCurveTo(10, -10, 10, 10, 0, 10);
        this.ctx.bezierCurveTo(-10, 10, -10, -10, 0, -10);
        this.ctx.fill();
        this.ctx.restore();
      }
    }

    this.ctx.globalAlpha = 1.0;
    requestAnimationFrame((t) => this.loop(t));
  }
}
