/* ═══════════════════════════════════════════
   AETHER — Cinematic Landing Page
   script.js
═══════════════════════════════════════════ */

(function () {
  'use strict';

  // ─────────────────────────────────────────
  // State
  // ─────────────────────────────────────────
  let scrollY     = 0;
  let targetScrollY = 0;
  let mouseX      = window.innerWidth  / 2;
  let mouseY      = window.innerHeight / 2;
  let cursorX     = mouseX;
  let cursorY     = mouseY;
  let glowX       = mouseX;
  let glowY       = mouseY;
  let rafId       = null;

  const vh = () => window.innerHeight;
  const vw = () => window.innerWidth;

  // ─────────────────────────────────────────
  // Elements
  // ─────────────────────────────────────────
  const loader         = document.getElementById('loader');
  const cursorDot      = document.getElementById('cursor-dot');
  const cursorGlow     = document.getElementById('cursor-glow');
  const bgLayer        = document.getElementById('bg-layer');
  const mgLayer        = document.getElementById('mg-layer');
  const fgLayer        = document.getElementById('fg-layer');
  const bgImg          = document.getElementById('bg-img');
  const mgImg          = document.getElementById('mg-img');
  const canvas         = document.getElementById('particle-canvas');
  const ctx            = canvas.getContext('2d');
  const orbSculpture   = document.getElementById('orb-sculpture');
  const s1Content      = document.getElementById('scene-1-content');
  const sceneVoid      = document.getElementById('scene-void');
  const crystals       = document.querySelectorAll('.crystal');
  const revealLines    = document.querySelectorAll('.reveal-line');
  const revealFades    = document.querySelectorAll('.reveal-fade');

  // ─────────────────────────────────────────
  // Loader
  // ─────────────────────────────────────────
  window.addEventListener('load', () => {
    setTimeout(() => {
      loader.classList.add('hidden');
      startEngine();
    }, 1800);
  });

  // ─────────────────────────────────────────
  // Canvas Resize
  // ─────────────────────────────────────────
  function resizeCanvas() {
    canvas.width  = vw();
    canvas.height = vh();
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // ─────────────────────────────────────────
  // Particle System — Antigravity
  // ─────────────────────────────────────────
  const PARTICLE_COUNT = 90;
  const particles = [];

  class Particle {
    constructor() { this.reset(true); }

    reset(initial = false) {
      this.x    = Math.random() * vw();
      this.y    = initial ? Math.random() * vh() : vh() + 20;
      this.size = Math.random() * 2.2 + 0.3;
      this.speed = Math.random() * 0.4 + 0.1;
      this.drift = (Math.random() - 0.5) * 0.3;
      this.opacity  = Math.random() * 0.6 + 0.1;
      this.opacityTarget = this.opacity;
      this.twinkleSpeed  = Math.random() * 0.012 + 0.004;
      this.twinkleOffset = Math.random() * Math.PI * 2;
      this.color = Math.random() > 0.65
        ? `rgba(201,169,110,`   // gold
        : Math.random() > 0.4
          ? `rgba(140,180,220,` // ice blue
          : `rgba(240,230,210,`; // warm white
      // cursor interaction
      this.vx = 0;
      this.vy = 0;
    }

    update(t, mx, my) {
      // Antigravity upward drift
      this.y -= this.speed;
      this.x += this.drift + this.vx;

      // Cursor repulsion — gentle
      const dx = this.x - mx;
      const dy = this.y - my;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        const force = (120 - dist) / 120 * 0.25;
        this.vx += (dx / dist) * force;
        this.vy += (dy / dist) * force;
      }
      this.vx *= 0.93;
      this.vy *= 0.93;
      this.y += this.vy;

      // Twinkle
      const tw = Math.sin(t * this.twinkleSpeed + this.twinkleOffset);
      this.opacity = this.opacityTarget * (0.6 + 0.4 * tw);

      // Reset when off screen
      if (this.y < -10 || this.x < -20 || this.x > vw() + 20) {
        this.reset();
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);

      const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 3);
      gradient.addColorStop(0, this.color + this.opacity + ')');
      gradient.addColorStop(1, this.color + '0)');

      ctx.fillStyle = gradient;
      ctx.shadowBlur  = this.size * 6;
      ctx.shadowColor = this.color + '0.5)';
      ctx.fill();
      ctx.restore();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

  // ─────────────────────────────────────────
  // Mouse / Cursor
  // ─────────────────────────────────────────
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  document.addEventListener('mouseenter', () => {
    cursorDot.style.opacity  = '1';
    cursorGlow.style.opacity = '1';
  });

  document.addEventListener('mouseleave', () => {
    cursorDot.style.opacity  = '0';
    cursorGlow.style.opacity = '0';
  });

  // ─────────────────────────────────────────
  // Scroll
  // ─────────────────────────────────────────
  window.addEventListener('scroll', () => {
    targetScrollY = window.scrollY;
  }, { passive: true });

  // ─────────────────────────────────────────
  // Intersection Observer — Reveal
  // ─────────────────────────────────────────
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealLines.forEach(el => io.observe(el));
  revealFades.forEach(el => io.observe(el));

  // ─────────────────────────────────────────
  // Main Animation Loop
  // ─────────────────────────────────────────
  let t = 0;

  function tick() {
    t++;

    // Smooth scroll inertia
    scrollY += (targetScrollY - scrollY) * 0.08;

    // Cursor lag
    cursorX += (mouseX - cursorX) * 0.18;
    cursorY += (mouseY - cursorY) * 0.18;
    glowX   += (mouseX - glowX)   * 0.06;
    glowY   += (mouseY - glowY)   * 0.06;

    cursorDot.style.left  = cursorX + 'px';
    cursorDot.style.top   = cursorY + 'px';
    cursorGlow.style.left = glowX   + 'px';
    cursorGlow.style.top  = glowY   + 'px';

    // ── Scene 1 Parallax (scroll-driven) ──
    const voidH    = sceneVoid ? sceneVoid.offsetHeight : vh();
    const scrollPct = Math.min(scrollY / (voidH - vh()), 1);

    if (bgLayer) {
      // Background: slowest — slight upward drift
      const bgY = scrollY * 0.12;
      const bgScale = 1 + scrollPct * 0.06;
      bgImg.style.transform = `translateY(${bgY}px) scale(${bgScale})`;
    }

    if (mgLayer) {
      // Midground: medium speed
      const mgY = scrollY * 0.28;
      mgImg.style.transform = `translateY(${mgY}px)`;
    }

    if (fgLayer) {
      // Foreground: fastest
      const fgY = scrollY * 0.52;
      fgLayer.style.transform = `translateY(${fgY}px)`;
    }

    // ── Depth of Field — scroll deepens blur ──
    if (bgImg) {
      const bgBlur = 3 + scrollPct * 4;
      bgImg.style.filter = `blur(${bgBlur}px) brightness(${0.55 - scrollPct * 0.15})`;
    }
    if (mgImg) {
      const mgBlur = Math.max(0, scrollPct * 3 - 0.5);
      mgImg.style.filter = `blur(${mgBlur}px) brightness(${0.7 - scrollPct * 0.1}) saturate(1.3)`;
    }

    // ── Scene 1 Content mouse parallax ──
    if (s1Content) {
      const nX = (mouseX / vw() - 0.5) * 2;
      const nY = (mouseY / vh() - 0.5) * 2;
      s1Content.style.transform = `translate(${nX * -8}px, ${nY * -6}px)`;
    }

    // ── Orb Sculpture cursor tilt ──
    if (orbSculpture) {
      const nX = (mouseX / vw() - 0.5) * 2;
      const nY = (mouseY / vh() - 0.5) * 2;
      orbSculpture.style.transform = `translateY(-50%) rotateY(${nX * 15}deg) rotateX(${-nY * 10}deg)`;
    }

    // ── Crystal cursor depth displacement ──
    crystals.forEach((crystal, i) => {
      const nX = (mouseX / vw() - 0.5);
      const nY = (mouseY / vh() - 0.5);
      const depth = 0.5 + i * 0.3;
      crystal.style.transform = `rotate(${crystal.dataset.r || '12'}deg) translate(${nX * depth * 18}px, ${nY * depth * 12}px)`;
    });

    // ── Particles ──
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.update(t, mouseX, mouseY);
      p.draw(ctx);
    }

    rafId = requestAnimationFrame(tick);
  }

  function startEngine() {
    if (rafId) cancelAnimationFrame(rafId);
    tick();
  }

  // Store crystal rotation values
  crystals.forEach((c, i) => {
    const rotations = [12, -8, -15, 6];
    c.dataset.r = rotations[i] || 0;
  });

  // Scroll indicator hide on scroll
  const scrollIndicator = document.getElementById('scroll-indicator');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 80 && scrollIndicator) {
      scrollIndicator.style.opacity = '0';
      scrollIndicator.style.transform = 'translateY(10px)';
    }
  }, { passive: true });

  // ─────────────────────────────────────────
  // CTA Hover glow ripple
  // ─────────────────────────────────────────
  const ctaBtn = document.getElementById('cta-main');
  if (ctaBtn) {
    ctaBtn.addEventListener('mousemove', (e) => {
      const rect = ctaBtn.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top)  / rect.height) * 100;
      ctaBtn.style.setProperty('--mx', x + '%');
      ctaBtn.style.setProperty('--my', y + '%');
    });
  }

  // ─────────────────────────────────────────
  // Performance: pause particles when tab hidden
  // ─────────────────────────────────────────
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    } else {
      startEngine();
    }
  });

})();
