/* ==========================================================================
   XRGV — Interactive Circuit Board Flow & Electric Sparks Engine
   ========================================================================== */

(() => {
  'use strict';

  // ------------------------------------------------------------------------
  // 1. Live Electronic Circuit Flow Animation (#circuit-canvas)
  // ------------------------------------------------------------------------
  const circuitCanvas = document.getElementById('circuit-canvas');
  const cCtx = circuitCanvas ? circuitCanvas.getContext('2d') : null;
  let cw = 0, ch = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let traces = [];
  let pulses = [];
  let nodes = [];

  function resizeCircuit() {
    if (!circuitCanvas) return;
    cw = window.innerWidth;
    ch = window.innerHeight;
    circuitCanvas.width = Math.floor(cw * dpr);
    circuitCanvas.height = Math.floor(ch * dpr);
    circuitCanvas.style.width = cw + 'px';
    circuitCanvas.style.height = ch + 'px';
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildPCBNetwork();
  }

  function buildPCBNetwork() {
    traces = [];
    pulses = [];
    nodes = [];

    const grid = cw < 700 ? 48 : 56;
    const count = cw < 700 ? 18 : 34;
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, 1], [1, -1], [-1, -1]
    ];

    for (let i = 0; i < count; i++) {
      let x = Math.floor(Math.random() * (cw / grid)) * grid;
      let y = Math.floor(Math.random() * (ch / grid)) * grid;
      const pts = [{ x, y }];
      const segs = 4 + Math.floor(Math.random() * 5);
      let prevDirIdx = Math.floor(Math.random() * 4);

      for (let s = 0; s < segs; s++) {
        // Alternate mostly straight PCB runs with 45-degree chamfer corners
        const useDiag = Math.random() < 0.32;
        const dirIdx = useDiag ? 4 + Math.floor(Math.random() * 4) : (Math.random() < 0.5 ? prevDirIdx : Math.floor(Math.random() * 4));
        prevDirIdx = dirIdx;
        const len = (1 + Math.floor(Math.random() * 3)) * grid;
        x += dirs[dirIdx][0] * len;
        y += dirs[dirIdx][1] * len;
        x = Math.max(-grid, Math.min(cw + grid, x));
        y = Math.max(-grid, Math.min(ch + grid, y));
        pts.push({ x, y });
      }

      // Compute segment lengths
      let totalLen = 0;
      const segLens = [];
      for (let k = 0; k < pts.length - 1; k++) {
        const dx = pts[k + 1].x - pts[k].x;
        const dy = pts[k + 1].y - pts[k].y;
        const l = Math.hypot(dx, dy);
        segLens.push(l);
        totalLen += l;
      }

      if (totalLen > grid * 2) {
        const isGold = Math.random() < 0.28;
        traces.push({ pts, segLens, totalLen, isGold });
        nodes.push({ x: pts[0].x, y: pts[0].y, isGold, phase: Math.random() * Math.PI * 2 });
        nodes.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y, isGold, phase: Math.random() * Math.PI * 2 });

        // Launch 1-2 live electronic pulses per trace
        const pCount = Math.random() < 0.5 ? 2 : 1;
        for (let p = 0; p < pCount; p++) {
          pulses.push({
            traceIdx: traces.length - 1,
            dist: Math.random() * totalLen,
            speed: 55 + Math.random() * 95,
            dir: Math.random() < 0.5 ? 1 : -1,
            tail: 42 + Math.random() * 68,
            isGold
          });
        }
      }
    }
  }

  function pointAtDist(trace, dist) {
    let rem = Math.max(0, Math.min(trace.totalLen, dist));
    for (let i = 0; i < trace.segLens.length; i++) {
      if (rem <= trace.segLens[i] || i === trace.segLens.length - 1) {
        const t = trace.segLens[i] > 0 ? rem / trace.segLens[i] : 0;
        return {
          x: trace.pts[i].x + (trace.pts[i + 1].x - trace.pts[i].x) * t,
          y: trace.pts[i].y + (trace.pts[i + 1].y - trace.pts[i].y) * t
        };
      }
      rem -= trace.segLens[i];
    }
    return trace.pts[0];
  }

  let lastTime = performance.now();

  function drawCircuit(now) {
    if (!cCtx) return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    cCtx.clearRect(0, 0, cw, ch);

    // Subtle static PCB traces
    for (const tr of traces) {
      cCtx.beginPath();
      cCtx.moveTo(tr.pts[0].x, tr.pts[0].y);
      for (let i = 1; i < tr.pts.length; i++) {
        cCtx.lineTo(tr.pts[i].x, tr.pts[i].y);
      }
      cCtx.strokeStyle = tr.isGold ? 'rgba(245, 185, 66, 0.14)' : 'rgba(0, 229, 255, 0.16)';
      cCtx.lineWidth = 1.4;
      cCtx.stroke();
    }

    // Via pads / nodes pulsing gently
    for (const nd of nodes) {
      const glow = 0.35 + 0.35 * Math.sin(now * 0.0028 + nd.phase);
      cCtx.beginPath();
      cCtx.arc(nd.x, nd.y, 3.2, 0, Math.PI * 2);
      cCtx.fillStyle = nd.isGold
        ? `rgba(245, 185, 66, ${glow * 0.85})`
        : `rgba(0, 229, 255, ${glow * 0.9})`;
      cCtx.fill();

      cCtx.beginPath();
      cCtx.arc(nd.x, nd.y, 6, 0, Math.PI * 2);
      cCtx.strokeStyle = nd.isGold
        ? `rgba(245, 185, 66, ${glow * 0.25})`
        : `rgba(0, 229, 255, ${glow * 0.28})`;
      cCtx.lineWidth = 1;
      cCtx.stroke();
    }

    // Live traveling electronic signal pulses
    cCtx.save();
    for (const p of pulses) {
      const tr = traces[p.traceIdx];
      if (!tr) continue;
      p.dist += p.speed * p.dir * dt;
      if (p.dist > tr.totalLen + p.tail) p.dist = -p.tail;
      if (p.dist < -p.tail) p.dist = tr.totalLen + p.tail;

      const head = pointAtDist(tr, p.dist);
      const tail = pointAtDist(tr, p.dist - p.dir * p.tail);

      const grad = cCtx.createLinearGradient(tail.x, tail.y, head.x, head.y);
      if (p.isGold) {
        grad.addColorStop(0, 'rgba(245, 185, 66, 0)');
        grad.addColorStop(0.65, 'rgba(245, 185, 66, 0.55)');
        grad.addColorStop(1, 'rgba(255, 240, 190, 0.98)');
      } else {
        grad.addColorStop(0, 'rgba(0, 229, 255, 0)');
        grad.addColorStop(0.65, 'rgba(0, 229, 255, 0.65)');
        grad.addColorStop(1, 'rgba(220, 252, 255, 1)');
      }

      cCtx.beginPath();
      const steps = 10;
      for (let s = 0; s <= steps; s++) {
        const d = p.dist - p.dir * p.tail * (1 - s / steps);
        const pt = pointAtDist(tr, d);
        if (s === 0) cCtx.moveTo(pt.x, pt.y);
        else cCtx.lineTo(pt.x, pt.y);
      }
      cCtx.strokeStyle = grad;
      cCtx.lineWidth = 2.6;
      cCtx.lineCap = 'round';
      cCtx.shadowBlur = 12;
      cCtx.shadowColor = p.isGold ? '#f5b942' : '#00e5ff';
      cCtx.stroke();

      // Bright head spark dot
      cCtx.beginPath();
      cCtx.arc(head.x, head.y, 2.5, 0, Math.PI * 2);
      cCtx.fillStyle = '#ffffff';
      cCtx.fill();
    }
    cCtx.restore();

    requestAnimationFrame(drawCircuit);
  }

  // ------------------------------------------------------------------------
  // 2. Electric Sparks Cursor Effect (#spark-canvas)
  // ------------------------------------------------------------------------
  const sparkCanvas = document.getElementById('spark-canvas');
  const sCtx = sparkCanvas ? sparkCanvas.getContext('2d') : null;
  let sw = 0, sh = 0;
  let sparks = [];
  let arcs = [];

  function resizeSparks() {
    if (!sparkCanvas) return;
    sw = window.innerWidth;
    sh = window.innerHeight;
    sparkCanvas.width = Math.floor(sw * dpr);
    sparkCanvas.height = Math.floor(sh * dpr);
    sparkCanvas.style.width = sw + 'px';
    sparkCanvas.style.height = sh + 'px';
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function emitSparks(x, y, count = 8, energy = 1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (65 + Math.random() * 195) * energy;
      const palette = ['#ffffff', '#7df6ff', '#00e5ff', '#29a9ff', '#f5b942'];
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0,
        maxLife: 0.24 + Math.random() * 0.36,
        size: 1.4 + Math.random() * 2.2,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }

    // Occasional jagged mini lightning arc for realistic electric discharge
    if (Math.random() < 0.55) {
      const segs = 4 + Math.floor(Math.random() * 3);
      const pts = [{ x, y }];
      let ax = x, ay = y;
      const baseAngle = Math.random() * Math.PI * 2;
      for (let s = 0; s < segs; s++) {
        const a = baseAngle + (Math.random() - 0.5) * 1.1;
        const step = (10 + Math.random() * 16) * energy;
        ax += Math.cos(a) * step;
        ay += Math.sin(a) * step;
        pts.push({ x: ax, y: ay });
      }
      arcs.push({ pts, life: 0, maxLife: 0.14 + Math.random() * 0.08 });
    }
  }

  let lastSparkTime = performance.now();
  function animateSparks(now) {
    if (!sCtx) return;
    const dt = Math.min((now - lastSparkTime) / 1000, 0.05);
    lastSparkTime = now;

    sCtx.clearRect(0, 0, sw, sh);

    // Draw sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      const prevX = sp.x;
      const prevY = sp.y;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 260 * dt; // subtle spark gravity
      sp.vx *= 0.94;
      sp.vy *= 0.94;

      const alpha = 1 - sp.life / sp.maxLife;
      sCtx.save();
      sCtx.globalAlpha = alpha;
      sCtx.strokeStyle = sp.color;
      sCtx.lineWidth = sp.size;
      sCtx.lineCap = 'round';
      sCtx.shadowBlur = 10;
      sCtx.shadowColor = sp.color;
      sCtx.beginPath();
      sCtx.moveTo(prevX, prevY);
      sCtx.lineTo(sp.x, sp.y);
      sCtx.stroke();
      sCtx.restore();
    }

    // Draw electric jagged arcs
    for (let i = arcs.length - 1; i >= 0; i--) {
      const arc = arcs[i];
      arc.life += dt;
      if (arc.life >= arc.maxLife) {
        arcs.splice(i, 1);
        continue;
      }
      const alpha = 1 - arc.life / arc.maxLife;
      sCtx.save();
      sCtx.globalAlpha = alpha;
      sCtx.strokeStyle = '#c8faff';
      sCtx.shadowColor = '#00e5ff';
      sCtx.shadowBlur = 14;
      sCtx.lineWidth = 1.6;
      sCtx.beginPath();
      sCtx.moveTo(arc.pts[0].x, arc.pts[0].y);
      for (let k = 1; k < arc.pts.length; k++) {
        sCtx.lineTo(arc.pts[k].x, arc.pts[k].y);
      }
      sCtx.stroke();
      sCtx.restore();
    }

    requestAnimationFrame(animateSparks);
  }

  // Attach hover & move spark emitters to all interactive items
  let moveThrottle = 0;
  document.addEventListener('pointerover', (e) => {
    const target = e.target.closest('.spark-target, .btn, .card, a, button, .trust-pill, .meta-item, .logo-orb-wrap');
    if (target) {
      emitSparks(e.clientX, e.clientY, 10, 1.05);
    }
  });

  document.addEventListener('pointermove', (e) => {
    // Subtle background parallax zoom tilt
    const bg = document.querySelector('.bg-motherboard');
    if (bg) {
      const px = ((e.clientX / window.innerWidth) - 0.5) * -18;
      const py = ((e.clientY / window.innerHeight) - 0.5) * -12;
      bg.style.setProperty('--px', px.toFixed(1) + 'px');
      bg.style.setProperty('--py', py.toFixed(1) + 'px');
    }

    const now = performance.now();
    if (now - moveThrottle < 45) return;
    const target = e.target.closest('.spark-target, .btn, .card, a, button, .trust-pill, .meta-item, .logo-orb-wrap');
    if (target) {
      moveThrottle = now;
      emitSparks(e.clientX, e.clientY, 4, 0.72);
    }
  });

  document.addEventListener('pointerdown', (e) => {
    const target = e.target.closest('.spark-target, .btn, .card, a, button, .logo-orb-wrap');
    if (target) {
      emitSparks(e.clientX, e.clientY, 16, 1.25);
    }
  });

  // ------------------------------------------------------------------------
  // 3. Navbar Scroll Effect & Zoom-In / Zoom-Out Reveal Observer
  // ------------------------------------------------------------------------
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 24);
    }
  }, { passive: true });

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
      } else {
        // Subtle zoom-out reset only when fully scrolled away above/below
        if (entry.boundingClientRect.top > window.innerHeight + 60) {
          entry.target.classList.remove('in-view');
        }
      }
    }
  }, { threshold: 0.14 });

  document.querySelectorAll('.zoom-reveal').forEach((el) => observer.observe(el));

  // ------------------------------------------------------------------------
  // 4. Copy Issuer Public Key + Toast
  // ------------------------------------------------------------------------
  const toast = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  const copyBtn = document.getElementById('copy-key-btn');
  const issuerKey = 'GDGUVQ7LWTMBBASDSPYTVQQ4T43CTCLCM3R4O53SJZVNRGVSCTN6XRGV';

  if (copyBtn) {
    copyBtn.addEventListener('click', async (e) => {
      try {
        await navigator.clipboard.writeText(issuerKey);
        showToast('Issuer public key copied to clipboard');
      } catch {
        const ta = document.createElement('textarea');
        ta.value = issuerKey;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('Issuer public key copied');
      }
      emitSparks(e.clientX, e.clientY, 18, 1.3);
    });
  }

  // ------------------------------------------------------------------------
  // 5. Zoom Modal Lightbox (Logo & TOML Manifest Inspector)
  // ------------------------------------------------------------------------
  const logoModal = document.getElementById('logo-modal');
  const tomlModal = document.getElementById('toml-modal');
  const openLogoBtn = document.getElementById('logo-zoom-trigger');
  const openTomlBtn = document.getElementById('view-toml-btn');
  const tomlContent = document.getElementById('toml-preview-code');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (openLogoBtn) {
    openLogoBtn.addEventListener('click', () => openModal(logoModal));
  }

  if (openTomlBtn) {
    openTomlBtn.addEventListener('click', async () => {
      openModal(tomlModal);
      if (tomlContent && !tomlContent.dataset.loaded) {
        try {
          const res = await fetch('.well-known/stellar.toml');
          if (res.ok) {
            tomlContent.textContent = await res.text();
            tomlContent.dataset.loaded = '1';
          }
        } catch {
          // Keep embedded fallback content if opened locally via file://
        }
      }
    });
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeModal(btn.closest('.modal-backdrop'));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(logoModal);
      closeModal(tomlModal);
    }
  });

  // ------------------------------------------------------------------------
  // Initialize Loops
  // ------------------------------------------------------------------------
  window.addEventListener('resize', () => {
    resizeCircuit();
    resizeSparks();
  });

  resizeCircuit();
  resizeSparks();
  requestAnimationFrame(drawCircuit);
  requestAnimationFrame(animateSparks);
})();
