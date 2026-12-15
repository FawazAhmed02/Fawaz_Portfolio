/* A quiet network graphic: thin lines, small nodes, a few pulses of "data" travelling along edges.
   Slow rotation, a slight tilt toward the cursor. Transparent, so it sits on the page without a box. */
(() => {
  const T = window.THREE, cv = document.getElementById('net');
  if (!T || !cv) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return cv.remove(); }
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setClearColor(0x000000, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 50); cam.position.z = 8;
  const g = new T.Group(); scene.add(g);

  // nodes spread over a slightly irregular sphere; connect close neighbours
  const N = 70, P = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + .5) / N * 2, rad = Math.sqrt(1 - y * y), a = i * 2.39996, k = 2.3 * (.86 + Math.random() * .28);
    P.push(new T.Vector3(Math.cos(a) * rad * k, y * k, Math.sin(a) * rad * k));
  }
  const E = [], pos = [];
  P.forEach((p, i) => P.slice(i + 1).map((q, j) => [p.distanceTo(q), j + i + 1]).sort((a, b) => a[0] - b[0]).slice(0, 2)
    .forEach(([d, j]) => { if (d < 1.55) { E.push([i, j]); pos.push(p.x, p.y, p.z, P[j].x, P[j].y, P[j].z); } }));
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const lineMat = new T.LineBasicMaterial({ color: 0x2a4bcf, transparent: true, opacity: .28 }); g.add(new T.LineSegments(lg, lineMat));

  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); return new T.CanvasTexture(c); })();
  const ng = new T.BufferGeometry().setFromPoints(P);
  const nodeMat = new T.PointsMaterial({ color: 0x2a4bcf, size: .14, map: dot, alphaTest: .4, transparent: true, sizeAttenuation: true }); g.add(new T.Points(ng, nodeMat));

  // pulses: a few brighter points moving along random edges
  const pulses = Array.from({ length: 9 }, () => ({ e: E[Math.random() * E.length | 0], t: Math.random(), v: .25 + Math.random() * .35 }));
  const pg = new T.BufferGeometry(); const pp = new Float32Array(pulses.length * 3); pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  const pulseMat = new T.PointsMaterial({ color: 0x0f1420, size: .2, map: dot, alphaTest: .4, transparent: true }); g.add(new T.Points(pg, pulseMat));
  const skin = () => { const d = document.documentElement.dataset.theme === 'dark'; lineMat.color.set(d ? 0x8ea8ff : 0x2a4bcf); lineMat.opacity = d ? .4 : .28; nodeMat.color.set(d ? 0x8ea8ff : 0x2a4bcf); pulseMat.color.set(d ? 0xffffff : 0x0f1420); if (calm) r.render(scene, cam); };
  skin(); addEventListener('themechange', skin);
  const setPulses = dt => pulses.forEach((p, i) => {
    p.t += dt * p.v; if (p.t >= 1) { p.t = 0; p.e = E[Math.random() * E.length | 0]; }
    const a = P[p.e[0]], b = P[p.e[1]]; pp[i * 3] = a.x + (b.x - a.x) * p.t; pp[i * 3 + 1] = a.y + (b.y - a.y) * p.t; pp[i * 3 + 2] = a.z + (b.z - a.z) * p.t;
  });

  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(cv); size();
  let mx = 0, my = 0, vis = true, last = performance.now();
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(cv);
  setPulses(0); g.rotation.set(.35, .6, 0); r.render(scene, cam); cv.classList.add('on');
  if (calm) return;
  r.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; if (!vis) return;
    g.rotation.y += dt * .12; g.rotation.x += ((.35 + my * .25) - g.rotation.x) * Math.min(1, dt * 2.5); g.rotation.z += ((-mx * .12) - g.rotation.z) * Math.min(1, dt * 2.5);
    setPulses(dt); pg.attributes.position.needsUpdate = true; r.render(scene, cam);
  });
})();
