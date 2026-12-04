// 3D-глобус для блока «Из любой страны — в Алматы» (Three.js, как у референса для 3D-иллюстраций).
// Точки суши (assets/data/land-dots.json, Natural Earth), маршруты в Алматы и бегущие по ним огоньки.
// Загружается лениво из motion.js, только когда блок рядом с экраном и есть WebGL.
export async function initGlobe(el, THREE, dotsUrl) {
  const css = getComputedStyle(document.documentElement);
  const accent = new THREE.Color(css.getPropertyValue('--accent').trim() || '#D3193A');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 4.2);

  const R = 1;
  const toXYZ = (lon, lat, r = R) => {
    const phi = (90 - lat) * Math.PI / 180;
    const th = (lon + 180) * Math.PI / 180;
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
  };

  const globe = new THREE.Group();
  scene.add(globe);

  // тёмная сфера и тонкий ободок
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 64, 64), new THREE.MeshBasicMaterial({ color: 0x1c2a35 })));
  // мягкое свечение по краю (атмосфера)
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.18, 64, 64),
    new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(0x7f95a6) } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 c; varying vec3 vN; void main(){ float i = pow(max(0.0, 0.72 - dot(vN, vec3(0.0,0.0,1.0))), 5.0); gl_FragColor = vec4(c * i, i); }',
      side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
  );
  scene.add(halo);

  // суша точками
  const raw = await fetch(dotsUrl).then((r) => r.json());
  const pos = new Float32Array(raw.length / 2 * 3);
  for (let i = 0, j = 0; i < raw.length; i += 2, j += 3) {
    const v = toXYZ(raw[i], raw[i + 1], R * 1.001);
    pos[j] = v.x; pos[j + 1] = v.y; pos[j + 2] = v.z;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  globe.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x8c9ba6, size: 0.012, transparent: true, opacity: 0.75, sizeAttenuation: true })));

  // Алматы и маршруты
  const ALA = [76.95, 43.24];
  const FROM = [
    [87.6, 43.8], [113.3, 23.1], [121.5, 31.2], [116.4, 39.9], [127.0, 37.6], // Китай, Корея
    [29.0, 41.0], [37.6, 55.8], [13.4, 52.5], [9.2, 45.5], [2.35, 48.85], // Турция, Россия, Европа
    [55.3, 25.2], [69.2, 41.3], [72.9, 19.1], // ОАЭ, Узбекистан, Индия
  ];
  const end = toXYZ(...ALA);
  const arcs = FROM.map(([lo, la], i) => {
    const a = toXYZ(lo, la);
    const mid = a.clone().add(end).multiplyScalar(0.5);
    const lift = 1 + a.distanceTo(end) * 0.45;
    mid.normalize().multiplyScalar(R * lift);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, end);
    const g = new THREE.BufferGeometry().setFromPoints(curve.getPoints(64));
    globe.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.45 })));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    globe.add(dot);
    const src = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    src.position.copy(a);
    globe.add(src);
    return { curve, dot, t: (i * 0.137) % 1, speed: 0.12 + (i % 4) * 0.02 };
  });
  const ala = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 20), new THREE.MeshBasicMaterial({ color: accent }));
  ala.position.copy(end);
  globe.add(ala);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.05, 48), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  ring.position.copy(end.clone().multiplyScalar(1.002));
  ring.lookAt(end.clone().multiplyScalar(2));
  globe.add(ring);

  // Алматы смотрит на зрителя, чуть выше центра
  const baseY = -Math.atan2(end.x, end.z);
  const baseX = ALA[1] * Math.PI / 180 * 0.55;
  globe.rotation.set(baseX, baseY, 0);

  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight || w;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  // Вращение: медленно само, мышкой можно повернуть с инерцией, потом плавно возвращается к Алматы
  let offY = 0, offX = 0, vY = 0, vX = 0, drag = false, px0 = 0, py0 = 0;
  el.addEventListener('pointerdown', (e) => { drag = true; px0 = e.clientX; py0 = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add('is-drag'); });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const k = 3.2 / el.clientWidth;
    vY = (e.clientX - px0) * k; vX = (e.clientY - py0) * k * 0.6;
    offY += vY; offX = Math.max(-0.5, Math.min(0.5, offX + vX));
    px0 = e.clientX; py0 = e.clientY;
  });
  const up = () => { drag = false; el.classList.remove('is-drag'); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);

  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(el);
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (visible) {
      const time = now / 1000;
      if (!drag) {
        vY *= 0.94; vX *= 0.94;
        offY += vY; offX += vX;
        offY += (0 - offY) * 0.012; offX += (0 - offX) * 0.02;
      }
      globe.rotation.y = baseY + Math.sin(time * 0.07) * 0.18 + offY;
      globe.rotation.x = baseX + offX;
      arcs.forEach((a) => { a.t = (a.t + dt * a.speed) % 1; a.dot.position.copy(a.curve.getPoint(a.t)); });
      const s = 1 + ((time * 0.6) % 1) * 1.6;
      ring.scale.set(s, s, s);
      ring.material.opacity = 0.9 * (1 - ((time * 0.6) % 1));
      renderer.render(scene, camera);
    }
    if (!reduced) requestAnimationFrame(tick);
  };
  if (reduced) { arcs.forEach((a) => a.dot.position.copy(a.curve.getPoint(a.t))); renderer.render(scene, camera); }
  else requestAnimationFrame(tick);
  el.classList.add('is-ready');
}
