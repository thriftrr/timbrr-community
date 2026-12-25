<script setup>
 // Jon Knoll: the hyper page (blocks/jk_hyper.js). A whole page in one
 // block. Four sections sit on a fixed stage inside a 24px frame; the page's
 // own scroll drives a laggy "section index" that rests on each one, then
 // lurches. Each section leaves its own way (shear, drip, swing, peel), and
 // mid-move the stage melts through an SVG displacement filter. Over it, a 4D
 // surface drawn with three.js turns through the w axis (which is what makes
 // it fold inside out), morphs tesseract skin → Klein bottle → Möbius twisted
 // in w → Clifford torus, and swings from side to side.
 //
 // Still, stacked and scrolling normally: on the studio's canvas (where the
 // words are typed in) and for visitors who asked for less motion. The
 // object still turns there, slowly. three.js is imported only in the
 // browser, only when this block is on the page.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();

 // Its faces, from Google Fonts (already on every Timbrr page's list).
 useHead({
  link: [
   { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
   { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
   { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Instrument+Serif:ital@0;1&family=Space+Mono:wght@400;700&display=swap' },
  ],
 });

 const letters = computed(() => [...String(props.data.hero_hello || 'Hello.')]);
 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })));
 const tags = computed(() => (props.data.bio_tags ?? []).filter((tag) => hasWords(tag)));
 const links = computed(() => (props.data.links ?? []).filter((link) => hasWords(link.label)));
 const ticker = computed(() => props.data.marquee || '');
 const band = computed(() => Array.from({ length: 6 }, () => props.data.blog_band || ''));
 const meltAmount = computed(() => ({ off: 0, some: 0.45, lots: 1 })[props.data.melt] ?? 1);

 const root = ref(null);
 const stage = ref(null);
 const hyper = ref(null);
 const meltMap = ref(null);
 const meltNoise = ref(null);
 const sectionNo = ref('01 / 04');
 const shapeName = ref('Tesseract (skin)');
 const progress = ref(0);
 const still = ref(true); // stacked until the browser says otherwise

 let stop = () => {};

 onMounted(async () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  still.value = Boolean(canvas) || reduce;
  const html = document.documentElement;
  if (!still.value) html.classList.add('jk-hijack');
  await nextTick();

  const panels = [...root.value.querySelectorAll('.jk-panel')];
  const N = panels.length;
  const SHAPE_NAMES = ['Tesseract (skin)', 'Klein bottle (4D)', 'Möbius, twisted in w', 'Clifford torus'];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  // Rest on each section; move only in the middle 44% of each stretch.
  const plateau = (x) => {
   const i = Math.floor(x);
   return Math.min(N - 1, i + easeIO(clamp((x - i - 0.28) / 0.44, 0, 1)));
  };

  // ── the scroll: the page's own, read into a laggy section index ──
  let sTarget = 0;
  let s = 0;
  let sPrev = 0;
  let vel = 0;
  const readScroll = () => {
   const max = html.scrollHeight - innerHeight;
   sTarget = max > 0 ? (scrollY / max) * (N - 1) : 0;
  };
  if (!still.value) {
   addEventListener('scroll', readScroll, { passive: true });
   readScroll();
  }

  const recipes = [
   (d) => `translate3d(${d * 112}vw,${Math.abs(d) * -8}vh,0) rotate(${d * 14}deg) skewX(${d * -32}deg)`,
   (d) => `translate3d(0,${d * 105}vh,0) scale(${1 + Math.abs(d) * 0.5},${1 + Math.abs(d) * 2.4})`,
   (d) => `rotate(${d * -78}deg) scale(${1 - Math.abs(d) * 0.45})`,
   (d) => `translate3d(${d * -112}vw,${Math.abs(d) * 22}vh,0) skewY(${d * 24}deg)`,
  ];
  const origins = ['50% 50%', '50% 0%', '0% 100%', '100% 50%'];
  panels.forEach((p, i) => (p.style.transformOrigin = origins[i % 4]));
  const depthEls = panels.map((p) => [...p.querySelectorAll('[data-depth]')]);
  const layoutPanels = (se) => {
   panels.forEach((p, i) => {
    const d = i - se;
    const ad = Math.abs(d);
    if (ad >= 0.985) {
     p.style.visibility = 'hidden';
     return;
    }
    p.style.visibility = 'visible';
    p.style.zIndex = String(100 - Math.round(ad * 50));
    p.style.transform = recipes[i % 4](d);
    for (const el of depthEls[i]) {
     const k = parseFloat(el.dataset.depth);
     el.style.translate = `${d * k * 90}px ${d * k * -140}px`;
     el.style.rotate = `${d * k * 40}deg`;
    }
   });
  };

  // ── the 4D object ──
  let THREE = null;
  let renderer = null;
  try {
   THREE = await import('three');
   renderer = new THREE.WebGLRenderer({ canvas: hyper.value, antialias: true, alpha: true });
  } catch {
   renderer = null;
  }

  const TAU = Math.PI * 2;
  const sq = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.22);
  // Four 4D surfaces over one (u, v) grid, so they morph point for point.
  const SHAPES = [
   (u, v, o) => { o[0] = sq(Math.cos(u)); o[1] = sq(Math.sin(u)); o[2] = sq(Math.cos(v)); o[3] = sq(Math.sin(v)); },
   (u, v, o) => { const r = 0.62, a = 1.1 + r * Math.cos(v); o[0] = a * Math.cos(u); o[1] = a * Math.sin(u); o[2] = 1.5 * r * Math.sin(v) * Math.cos(u / 2); o[3] = 1.5 * r * Math.sin(v) * Math.sin(u / 2); },
   (u, v, o) => { const w = 0.78 * Math.cos(v), a = 1.08 + w * Math.cos(u / 2); o[0] = a * Math.cos(u); o[1] = a * Math.sin(u); o[2] = w * Math.sin(u / 2); o[3] = 0.6 * Math.sin(v) * Math.sin(1.5 * u); },
   (u, v, o) => { o[0] = 1.15 * Math.cos(u); o[1] = 1.15 * Math.sin(u); o[2] = 1.15 * Math.cos(v); o[3] = 1.15 * Math.sin(v); },
  ];
  const SPOTS = [
   { x: 0.5, y: -0.02, s: 1.0 },
   { x: 0.42, y: 0.18, s: 0.9 },
   { x: 0.6, y: 0.32, s: 0.82 },
   { x: -0.84, y: -0.1, s: 0.68 },
  ];

  let scene, camera, group, lineGeo, pointGeo, lineMat, pointMat, P, Q, pos, ppos, uv, scatter, pidx;
  const disposables = [];
  if (renderer) {
   renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
   scene = new THREE.Scene();
   camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
   camera.position.set(0, 0, 9);
   group = new THREE.Group();
   scene.add(group);
   const PALETTE = ['#ff4f8b', '#ffd60a', '#33cbbd', '#7a3cff', '#0d0d0d', '#5cc4ff', '#ffc89a'].map((c) => new THREE.Color(c));
   const small = innerWidth < 760;
   const NU = small ? 56 : 84;
   const NV = small ? 22 : 30;
   P = NU + 1;
   Q = NV + 1; // inclusive samples: no wrap-around chords across the Klein bottle's seam
   pos = new Float32Array(P * Q * 3);
   uv = new Float32Array(P * Q * 2);
   scatter = new Float32Array(P * Q * 3);
   const col = new Float32Array(P * Q * 3);
   let seed = 7;
   const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
   for (let j = 0; j < Q; j++) {
    for (let i = 0; i < P; i++) {
     const k = j * P + i;
     uv[k * 2] = (i / NU) * TAU;
     uv[k * 2 + 1] = (j / NV) * TAU;
     const c = PALETTE[(Math.floor(j / 3) + (i % 21 === 0 ? 2 : 0)) % PALETTE.length];
     col[k * 3] = c.r;
     col[k * 3 + 1] = c.g;
     col[k * 3 + 2] = c.b;
     const th = rnd() * TAU, ph = Math.acos(2 * rnd() - 1), r = 5 + rnd() * 5;
     scatter[k * 3] = r * Math.sin(ph) * Math.cos(th);
     scatter[k * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
     scatter[k * 3 + 2] = r * Math.cos(ph);
    }
   }
   const idx = [];
   for (let j = 0; j < Q; j++) for (let i = 0; i < NU; i++) idx.push(j * P + i, j * P + i + 1);
   for (let i = 0; i < P; i += 2) for (let j = 0; j < NV; j++) idx.push(j * P + i, (j + 1) * P + i);
   lineGeo = new THREE.BufferGeometry();
   lineGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
   lineGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
   lineGeo.setIndex(idx);
   lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 });
   group.add(new THREE.LineSegments(lineGeo, lineMat));
   pidx = [];
   for (let j = 0; j < Q; j += 3) for (let i = 0; i < P; i += 4) pidx.push(j * P + i);
   ppos = new Float32Array(pidx.length * 3);
   const pcol = new Float32Array(pidx.length * 3);
   pidx.forEach((k, n) => {
    const c = PALETTE[n % 4];
    pcol[n * 3] = c.r;
    pcol[n * 3 + 1] = c.g;
    pcol[n * 3 + 2] = c.b;
   });
   pointGeo = new THREE.BufferGeometry();
   pointGeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3).setUsage(THREE.DynamicDrawUsage));
   pointGeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
   // A drawn circle for the beads, not an image file.
   const dot = document.createElement('canvas');
   dot.width = dot.height = 64;
   const g = dot.getContext('2d');
   g.fillStyle = '#fff';
   g.beginPath();
   g.arc(32, 32, 26, 0, TAU);
   g.fill();
   g.lineWidth = 6;
   g.strokeStyle = '#0d0d0d';
   g.stroke();
   const dotTex = new THREE.CanvasTexture(dot);
   pointMat = new THREE.PointsMaterial({ size: small ? 0.16 : 0.13, map: dotTex, vertexColors: true, transparent: true, alphaTest: 0.4, opacity: 0, depthWrite: false });
   group.add(new THREE.Points(pointGeo, pointMat));
   disposables.push(lineGeo, pointGeo, lineMat, pointMat, dotTex);
  }

  const resize = () => {
   if (!renderer) return;
   const w = hyper.value.clientWidth, h = hyper.value.clientHeight;
   if (!w || !h) return;
   renderer.setSize(w, h, false);
   camera.aspect = w / h;
   camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  const A = [0, 0, 0, 0];
  const B = [0, 0, 0, 0];
  const updateObject = (t, se, intro) => {
   const i0 = Math.floor(se), i1 = Math.min(N - 1, i0 + 1), m = easeIO(se - i0);
   const fA = SHAPES[i0], fB = SHAPES[i1];
   // Turning through w is what folds it inside out; scroll speed whips it.
   const spin = vel * 60;
   const axw = t * 0.42 + se * 1.7 + spin, ayw = t * 0.31 - se * 0.9, azw = t * 0.23 + spin * 0.5, axy = t * 0.11;
   const cxw = Math.cos(axw), sxw = Math.sin(axw), cyw = Math.cos(ayw), syw = Math.sin(ayw), czw = Math.cos(azw), szw = Math.sin(azw), cxy = Math.cos(axy), sxy = Math.sin(axy);
   const wob = 0.05 + Math.abs(vel) * 6;
   const D = 2.6;
   const iIntro = easeOutExpo(intro);
   for (let k = 0, n = P * Q; k < n; k++) {
    const u = uv[k * 2], v = uv[k * 2 + 1];
    fA(u, v, A);
    fB(u, v, B);
    let x = A[0] + (B[0] - A[0]) * m, y = A[1] + (B[1] - A[1]) * m, z = A[2] + (B[2] - A[2]) * m, w = A[3] + (B[3] - A[3]) * m;
    const rip = wob * Math.sin(3 * u + t * 1.3) * Math.cos(2 * v - t);
    x += rip * x;
    y += rip * y;
    w += rip;
    let tx;
    tx = x * cxw - w * sxw; w = x * sxw + w * cxw; x = tx;
    tx = y * cyw - w * syw; w = y * syw + w * cyw; y = tx;
    tx = z * czw - w * szw; w = z * szw + w * czw; z = tx;
    tx = x * cxy - y * sxy; y = x * sxy + y * cxy; x = tx;
    const f = D / Math.max(0.45, D - w); // perspective from the fourth dimension
    const o = k * 3;
    pos[o] = scatter[o] + (x * f - scatter[o]) * iIntro;
    pos[o + 1] = scatter[o + 1] + (y * f - scatter[o + 1]) * iIntro;
    pos[o + 2] = scatter[o + 2] + (z * f - scatter[o + 2]) * iIntro;
   }
   pidx.forEach((k, n) => {
    ppos[n * 3] = pos[k * 3];
    ppos[n * 3 + 1] = pos[k * 3 + 1];
    ppos[n * 3 + 2] = pos[k * 3 + 2];
   });
   lineGeo.attributes.position.needsUpdate = true;
   pointGeo.attributes.position.needsUpdate = true;
   lineGeo.computeBoundingSphere();
   lineMat.opacity = 0.92 * clamp(intro * 1.6 - 0.3, 0, 1);
   pointMat.opacity = clamp(intro * 2, 0, 1);
   // Travel: across the window between sections, dipping through the middle.
   const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
   const halfW = halfH * camera.aspect;
   const narrow = camera.aspect < 0.8;
   const sA = SPOTS[i0 % 4], sB = SPOTS[i1 % 4];
   const sx = sA.x + (sB.x - sA.x) * m, sy = sA.y + (sB.y - sA.y) * m;
   const arc = Math.sin(Math.PI * m);
   const scale = (sA.s + (sB.s - sA.s) * m) * (1 + arc * 0.35) * (narrow ? 0.62 : 1);
   group.position.set(sx * halfW * (narrow ? 0.35 : 0.78), sy * halfH * (narrow ? 1.2 : 1) - arc * halfH * 0.35, 0);
   group.scale.setScalar(scale * (0.85 + 0.15 * iIntro));
   group.rotation.set(Math.sin(t * 0.2) * 0.25 + arc * 1.2, (1 - iIntro) * 4 + t * 0.05, arc * -0.6);
  };

  // ── the loop ──
  let raf = 0;
  const t0 = performance.now();
  const frame = (now) => {
   const t = (now - t0) / 1000;
   s += (sTarget - s) * (still.value ? 1 : 0.075); // laggy and elastic: the hijack
   vel = s - sPrev;
   sPrev = s;
   const se = still.value ? 0 : plateau(s);
   if (!still.value) {
    layoutPanels(se);
    const mid = Math.sin(Math.PI * (se - Math.floor(se)));
    const melt = Math.min(170, (mid * 72 + Math.abs(vel) * 2600) * meltAmount.value);
    if (melt > 0.6 && meltMap.value) {
     stage.value.classList.add('jk-melting');
     meltMap.value.setAttribute('scale', melt.toFixed(1));
     meltNoise.value.setAttribute('baseFrequency', `${(0.003 + mid * 0.004).toFixed(4)} ${(0.03 + mid * 0.05).toFixed(4)}`);
    } else stage.value.classList.remove('jk-melting');
    const cur = Math.round(se);
    sectionNo.value = `0${cur + 1} / 0${N}`;
    shapeName.value = SHAPE_NAMES[cur];
    progress.value = s / (N - 1);
   }
   if (renderer) {
    updateObject(still.value ? t * 0.25 : t, se, still.value ? 1 : clamp(t / 2.2, 0, 1));
    renderer.render(scene, camera);
   }
   raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  stop = () => {
   cancelAnimationFrame(raf);
   removeEventListener('scroll', readScroll);
   removeEventListener('resize', resize);
   html.classList.remove('jk-hijack');
   for (const d of disposables) d.dispose?.();
   renderer?.dispose();
  };
 });

 onBeforeUnmount(() => stop());
</script>

<template>
 <div ref="root" class="jk" :class="{ 'jk--still': still, 'jk--canvas': canvas }">
  <!-- the melt: displacement driven by how far through a move the stage is, and how fast -->
  <svg class="jk-defs" width="0" height="0" aria-hidden="true">
   <filter id="jk-melt" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence ref="meltNoise" type="fractalNoise" baseFrequency="0.004 0.045" numOctaves="2" seed="7" result="n" />
    <feDisplacementMap ref="meltMap" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
   </filter>
  </svg>

  <div class="jk-grain" aria-hidden="true"></div>

  <!-- the 24px frame -->
  <template v-if="!canvas">
   <div class="jk-fr jk-fr-t" aria-hidden="true">
    <div class="jk-marquee"><span>{{ ticker }}</span><span>{{ ticker }}</span></div>
   </div>
   <div class="jk-fr jk-fr-l" aria-hidden="true"></div>
   <div class="jk-fr jk-fr-r" aria-hidden="true"></div>
   <div class="jk-fr jk-fr-b" aria-hidden="true">
    <span>{{ sectionNo }}</span>
    <span class="jk-progress"><b :style="{ transform: `scaleX(${progress.toFixed(4)})` }"></b></span>
    <span>{{ shapeName }}</span>
   </div>
   <div class="jk-corner jk-c1" aria-hidden="true"><i></i></div>
   <div class="jk-corner jk-c2" aria-hidden="true"><i></i></div>
   <div class="jk-corner jk-c3" aria-hidden="true"><i></i></div>
   <div class="jk-corner jk-c4" aria-hidden="true"><i></i></div>
   <div class="jk-fr-inner" aria-hidden="true"></div>
  </template>

  <canvas ref="hyper" class="jk-hyper" aria-hidden="true"></canvas>

  <div ref="stage" class="jk-stage">
   <!-- 01 · hello -->
   <section class="jk-panel jk-hero" aria-label="Hello">
    <div class="jk-shape jk-tri-pills jk-hide-s" style="left: -70px; bottom: -120px" data-depth="1.4"></div>
    <div class="jk-shape jk-disc" style="width: 110px; height: 110px; background: var(--jk-yellow); left: 46%; bottom: 14%" data-depth="-1"></div>
    <div class="jk-shape jk-dot-grid jk-hide-s" style="right: 30%; top: 10%" data-depth="0.6"></div>
    <div class="jk-shape jk-ring-grid" style="right: 6%; bottom: 18%" data-depth="-0.8"></div>
    <svg class="jk-shape jk-line-art jk-hide-s" style="left: 52%; top: 9%; width: 180px; height: 60px" viewBox="0 0 180 60" data-depth="1" aria-hidden="true"><path d="M4 40 C 24 4, 44 4, 60 30 S 100 58, 118 26 S 160 6, 176 30" stroke="var(--jk-teal)" stroke-width="9" /></svg>
    <div class="jk-cube-wrap jk-hide-s" style="right: 14%; top: 58%" data-depth="-1.4"><div class="jk-cube"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>

    <TbText :data="data" field="hero_label" tag="p" class="jk-delicate jk-mono" />
    <h1 class="jk-harsh jk-hello" :aria-label="data.hero_hello">
     <span v-for="(ch, i) in letters" :key="i" :style="{ '--i': i }" aria-hidden="true">{{ ch }}</span>
    </h1>
    <TbText :data="data" field="hero_name" tag="p" class="jk-harsh jk-name" />
    <p class="jk-soft jk-lede"><TbText :data="data" field="hero_lede" class="jk-scallop" /> <TbText :data="data" field="hero_lede_tail" /></p>
    <p class="jk-slab-row"><TbText :data="data" field="hero_slab" class="jk-slab" /></p>
    <p class="jk-hint jk-mono"><TbText :data="data" field="hero_hint" class="jk-delicate" /></p>
   </section>

   <!-- 02 · the blog -->
   <section class="jk-panel jk-blog" aria-label="The blog">
    <div class="jk-band" style="top: 78%; transform: rotate(-6deg)" data-depth="2" aria-hidden="true">
     <span><template v-for="(words, i) in band" :key="i"><b></b>{{ words }} </template></span>
    </div>
    <div class="jk-shape jk-stripe-disc jk-hide-s" style="right: 8%; top: 8%" data-depth="-1"></div>
    <div class="jk-shape jk-ring jk-hide-s" style="width: 170px; height: 170px; right: 22%; bottom: 6%" data-depth="1.2"></div>
    <svg class="jk-shape jk-line-art jk-hide-s" style="left: 60%; top: 12%; width: 170px; height: 70px" viewBox="0 0 170 70" data-depth="0.8" aria-hidden="true"><path d="M4 22 L24 6 L44 22 L64 6 L84 22 L104 6 L124 22 L144 6 L166 22" stroke="var(--jk-bone)" stroke-width="7" /><path d="M4 52 L24 36 L44 52 L64 36 L84 52 L104 36 L124 52 L144 36 L166 52" stroke="var(--jk-bone)" stroke-width="7" /></svg>

    <TbText :data="data" field="blog_label" tag="p" class="jk-delicate jk-mono" />
    <h2 class="jk-harsh jk-big"><TbText :data="data" field="blog_line1" /><br /><TbText :data="data" field="blog_line2" tag="em" /> <TbText :data="data" field="blog_line3" /></h2>
    <div class="jk-copy">
     <a class="jk-btn" :href="data.blog_to || undefined"><TbText :data="data" field="blog_button" /></a>
     <p class="jk-soft"><TbText :data="data" field="blog_note" /> <TbText :data="data" field="blog_latest" class="jk-scallop" /></p>
    </div>
   </section>

   <!-- 03 · work -->
   <section class="jk-panel jk-work" aria-label="Selected work">
    <div class="jk-shape jk-line-grid jk-hide-s" style="right: 5%; top: 6%" data-depth="-0.6"></div>
    <div class="jk-shape jk-disc" style="width: 80px; height: 80px; background: var(--jk-pink); right: 20%; top: 5%" data-depth="1.2"></div>
    <svg class="jk-shape jk-line-art jk-hide-s" style="left: 40%; top: 8%; width: 200px; height: 60px" viewBox="0 0 200 60" data-depth="1.4" aria-hidden="true"><path d="M4 30 C 30 2, 50 58, 76 30 S 122 2, 148 30 S 186 50, 196 26" stroke="var(--jk-purple)" stroke-width="8" /></svg>

    <TbText :data="data" field="work_label" tag="p" class="jk-delicate jk-mono" />
    <TbText :data="data" field="work_title" tag="h2" class="jk-harsh jk-big" />
    <div class="jk-projects">
     <a v-for="{ item, index } in items" :key="index" class="jk-proj" :href="item.to || undefined">
      <span class="jk-tape-strip" aria-hidden="true"></span>
      <span class="jk-marker" aria-hidden="true">{{ index + 1 }}</span>
      <div class="jk-pat" aria-hidden="true"></div>
      <div class="jk-proj-body">
       <TbText :data="data" :field="`items.${index}.kicker`" tag="p" class="jk-mono jk-kicker" />
       <TbText :data="data" :field="`items.${index}.title`" tag="h3" />
       <TbText :data="data" :field="`items.${index}.line`" tag="p" class="jk-soft" />
       <span v-if="hasWords(data.work_link)" class="jk-mono jk-go jk-scallop">{{ data.work_link }}</span>
      </div>
     </a>
    </div>
   </section>

   <!-- 04 · about -->
   <section class="jk-panel jk-bio" aria-label="About">
    <div class="jk-shape jk-tri-pills jk-tri-teal jk-hide-s" style="right: -60px; top: -40px; width: 260px; height: 230px" data-depth="1"></div>
    <div class="jk-cube-wrap jk-hide-s" style="right: 9%; bottom: 16%" data-depth="-1.2"><div class="jk-cube"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
    <div class="jk-shape jk-dot-grid jk-dot-pink jk-hide-s" style="left: 44%; bottom: 10%" data-depth="0.8"></div>

    <TbText :data="data" field="bio_label" tag="p" class="jk-delicate jk-mono" />
    <TbText :data="data" field="bio_title" tag="h2" class="jk-harsh jk-big" />
    <div class="jk-bio-grid">
     <div class="jk-portrait" aria-hidden="true">
      <span class="jk-portrait-sun"></span>
      <div class="jk-face"></div>
      <div class="jk-plate">{{ data.portrait_label }}</div>
     </div>
     <div class="jk-bio-copy">
      <TbText :data="data" field="bio_p1" tag="p" multiline />
      <TbText :data="data" field="bio_p2" tag="p" class="jk-soft" />
      <div v-if="tags.length" class="jk-assoc"><span v-if="hasWords(data.bio_tags_label)">{{ data.bio_tags_label }}</span><span v-for="tag in tags" :key="tag">{{ tag }}</span></div>
      <div class="jk-bio-cta">
       <a class="jk-btn" :href="data.bio_to || undefined"><TbText :data="data" field="bio_button" /></a>
       <span v-if="links.length" class="jk-mono">
        <template v-for="(link, i) in links" :key="i"><span v-if="i"> &nbsp;·&nbsp; </span><a :href="link.to || undefined" class="jk-scallop">{{ link.label }}</a></template>
       </span>
      </div>
     </div>
    </div>
    <p class="jk-foot jk-mono"><span>{{ data.foot_left }}</span><span>{{ data.foot_right }}</span></p>
   </section>
  </div>
  <div class="jk-spacer" aria-hidden="true"></div>
 </div>
</template>

<style>
 /* Two systems that shouldn't work together:
    BRUTAL  raw paper, concrete, black slabs, mono, hard rules
    MEMPHIS pink, yellow, teal, purple, peach confetti and squiggles
    Held together by the frame, the 4D object, and nerve. */
 .jk {
  --jk-frame: 24px;
  --jk-ink: #0d0d0d;
  --jk-bone: #f1eee8;
  --jk-concrete: #d6d2ca;
  --jk-slab: #1a1a1a;
  --jk-pink: #ff4f8b;
  --jk-yellow: #ffd60a;
  --jk-teal: #33cbbd;
  --jk-purple: #7a3cff;
  --jk-peach: #ffc89a;
  --jk-sky: #5cc4ff;
  --jk-harsh: 'Black Ops One', Impact, sans-serif;
  --jk-soft: 'Instrument Serif', Georgia, serif;
  --jk-mono: 'Space Mono', ui-monospace, monospace;
  position: relative;
  background: var(--jk-bone);
  color: var(--jk-ink);
  font-family: var(--jk-soft);
  -webkit-font-smoothing: antialiased;
 }
 .jk *,
 .jk *::before,
 .jk *::after { box-sizing: border-box; }
 .jk p,
 .jk h1,
 .jk h2,
 .jk h3 { margin: 0; padding: 0; }
 :where(.jk) a { color: inherit; }
 .jk-defs { position: absolute; width: 0; height: 0; }
 .jk-grain {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: 0.5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .18 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
 }
 .jk--canvas .jk-grain { position: absolute; }

 /* the frame */
 .jk-fr { position: fixed; z-index: 60; pointer-events: none; background: var(--jk-bone); }
 .jk-fr-t { top: 0; left: 0; right: 0; height: var(--jk-frame); display: flex; align-items: center; overflow: hidden; border-bottom: 1px solid var(--jk-ink); }
 .jk-fr-b { bottom: 0; left: 0; right: 0; height: var(--jk-frame); display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--jk-frame) + 10px); border-top: 1px solid var(--jk-ink); font: 700 9px/1 var(--jk-mono); letter-spacing: 0.14em; text-transform: uppercase; }
 .jk-fr-l { top: 0; bottom: 0; left: 0; width: var(--jk-frame); border-right: 1px solid var(--jk-ink); background: var(--jk-bone) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='28'%3E%3Cpath d='M8 3 L16 9 L8 15 L16 21 L8 27' fill='none' stroke='%23ff4f8b' stroke-width='1.2'/%3E%3C/svg%3E") repeat-y center / 24px 28px; }
 .jk-fr-r { top: 0; bottom: 0; right: 0; width: var(--jk-frame); border-left: 1px solid var(--jk-ink); background: var(--jk-bone) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='28'%3E%3Ccircle cx='12' cy='14' r='3' fill='none' stroke='%2333cbbd' stroke-width='1.2'/%3E%3C/svg%3E") repeat-y center / 24px 28px; }
 .jk-marquee { display: flex; gap: 48px; white-space: nowrap; font: 700 9px/1 var(--jk-mono); letter-spacing: 0.16em; text-transform: uppercase; animation: jk-mq 38s linear infinite; padding-left: 48px; }
 @keyframes jk-mq { to { transform: translateX(-50%); } }
 .jk-corner { position: fixed; z-index: 61; width: var(--jk-frame); height: var(--jk-frame); pointer-events: none; display: grid; place-items: center; background: var(--jk-bone); }
 .jk-corner i { display: block; width: 10px; height: 10px; }
 .jk-c1 { top: 0; left: 0; }
 .jk-c1 i { background: var(--jk-pink); border-radius: 50%; }
 .jk-c2 { top: 0; right: 0; }
 .jk-c2 i { width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-bottom: 10px solid var(--jk-yellow); }
 .jk-c3 { bottom: 0; left: 0; }
 .jk-c3 i { background: var(--jk-teal); }
 .jk-c4 { bottom: 0; right: 0; }
 .jk-c4 i { border: 2px solid var(--jk-purple); border-radius: 50%; }
 .jk-progress { flex: 1; max-width: 260px; height: 5px; margin: 0 18px; border: 1px solid var(--jk-ink); position: relative; }
 .jk-progress b { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, var(--jk-pink) 0 6px, var(--jk-yellow) 6px 12px, var(--jk-teal) 12px 18px); transform-origin: left; transform: scaleX(0); }
 .jk-fr-inner { position: fixed; inset: calc(var(--jk-frame) + 6px); border: 1px dashed rgba(13, 13, 13, 0.28); z-index: 59; pointer-events: none; }

 /* the object */
 .jk-hyper { position: fixed; inset: var(--jk-frame); width: calc(100vw - var(--jk-frame) * 2); height: calc(100vh - var(--jk-frame) * 2); z-index: 4; pointer-events: none; }
 .jk--canvas .jk-hyper { position: absolute; inset: 0 0 auto auto; width: 60%; height: 100vh; }

 /* the stage */
 .jk-stage { position: relative; z-index: 3; }
 .jk-panel { position: relative; min-height: 100vh; padding: calc(var(--jk-frame) + 48px) calc(var(--jk-frame) + 56px); overflow: hidden; }
 .jk--canvas .jk-panel { padding: 48px 56px; }
 html.jk-hijack .jk-stage { position: fixed; inset: var(--jk-frame); overflow: hidden; }
 html.jk-hijack .jk-panel { position: absolute; inset: 0; min-height: 0; padding: 48px 56px; will-change: transform; backface-visibility: hidden; }
 html.jk-hijack .jk-spacer { height: 600vh; }
 .jk-melting { filter: url(#jk-melt); }

 /* type */
 .jk-harsh { font-family: var(--jk-harsh); font-weight: 400; text-transform: uppercase; line-height: 0.84; letter-spacing: -0.01em; }
 .jk-mono { font: 700 11px/1.4 var(--jk-mono); letter-spacing: 0.12em; text-transform: uppercase; }
 .jk-soft { font-family: var(--jk-soft); font-style: italic; }

 /* delicate trim: a double hairline, a dashed halo, two tiny rings */
 .jk-delicate { position: relative; display: inline-flex; align-items: center; gap: 10px; padding: 8px 14px; border: 3px double var(--jk-ink); outline: 1px dashed var(--jk-pink); outline-offset: 5px; }
 .jk-delicate::before,
 .jk-delicate::after { content: ''; position: absolute; width: 7px; height: 7px; border: 1px solid var(--jk-ink); border-radius: 50%; background: var(--jk-bone); }
 .jk-delicate::before { left: -11px; top: -11px; }
 .jk-delicate::after { right: -11px; bottom: -11px; }
 .jk-scallop { padding-bottom: 10px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='8'%3E%3Cpath d='M0 1 Q4 8 8 1 T16 1' fill='none' stroke='%23ff4f8b' stroke-width='1.3'/%3E%3C/svg%3E") repeat-x left bottom / 16px 8px; }

 /* a brutal button with delicate trim */
 .jk-btn { display: inline-flex; align-items: center; gap: 14px; font: 400 clamp(20px, 2.2vw, 30px)/1 var(--jk-harsh); text-transform: uppercase; text-decoration: none; color: var(--jk-ink); background: var(--jk-bone); padding: 20px 28px; border: 3px double var(--jk-ink); outline: 1px dashed var(--jk-teal); outline-offset: 7px; box-shadow: 12px 12px 0 var(--jk-yellow), 12px 12px 0 2px var(--jk-ink); transition: transform 0.2s cubic-bezier(0.2, 2.4, 0.4, 1), box-shadow 0.2s; }
 .jk-btn:hover { transform: translate(-4px, -4px) rotate(-1.5deg); box-shadow: 18px 18px 0 var(--jk-pink), 18px 18px 0 2px var(--jk-ink); }
 .jk-btn:focus-visible { outline: 3px solid var(--jk-purple); }

 /* memphis shapes */
 .jk-shape { position: absolute; pointer-events: none; }
 .jk-tri-pills { width: 300px; height: 260px; clip-path: polygon(0 0, 100% 40%, 8% 100%); background: var(--jk-pink) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Cg stroke='%230d0d0d' stroke-width='9' stroke-linecap='round'%3E%3Cpath d='M10 12 l9 6'/%3E%3Cpath d='M40 8 l-3 11'/%3E%3Cpath d='M30 40 l10 2'/%3E%3Cpath d='M8 44 l2 9'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 60px 60px; }
 .jk-tri-teal { background-color: var(--jk-teal); transform: scaleX(-1); }
 .jk-dot-grid { width: 150px; height: 150px; background: radial-gradient(circle, var(--jk-ink) 2.2px, transparent 2.8px) 0 0 / 18px 18px; }
 .jk-dot-pink { background: radial-gradient(circle, var(--jk-pink) 2.2px, transparent 2.8px) 0 0 / 18px 18px; }
 .jk-ring-grid { width: 130px; height: 96px; background: radial-gradient(circle, transparent 5px, var(--jk-yellow) 5.5px 7.5px, transparent 8px) 0 0 / 30px 30px; }
 .jk-line-grid { width: 200px; height: 170px; background: linear-gradient(var(--jk-ink) 1.5px, transparent 1.5px) 0 0 / 34px 34px, linear-gradient(90deg, var(--jk-ink) 1.5px, transparent 1.5px) 0 0 / 34px 34px; border-right: 1.5px solid var(--jk-ink); border-bottom: 1.5px solid var(--jk-ink); }
 .jk-stripe-disc { width: 150px; height: 150px; border-radius: 50%; background: repeating-linear-gradient(45deg, var(--jk-bone) 0 4px, transparent 4px 11px); }
 .jk-disc { border-radius: 50%; }
 .jk-ring { border-radius: 50%; border: 22px solid var(--jk-peach); }
 .jk-line-art { fill: none; stroke-linecap: round; stroke-linejoin: round; }
 .jk-line-art path { fill: none; }
 .jk-cube-wrap { position: absolute; width: 90px; height: 90px; perspective: 600px; pointer-events: none; }
 .jk-cube { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; animation: jk-cube 14s linear infinite; }
 .jk-cube i { position: absolute; inset: 0; border: 2px solid var(--jk-ink); }
 .jk-cube i:nth-child(1) { background: var(--jk-peach); transform: translateZ(45px); }
 .jk-cube i:nth-child(2) { background: var(--jk-sky); transform: rotateY(90deg) translateZ(45px); }
 .jk-cube i:nth-child(3) { background: var(--jk-pink); transform: rotateX(90deg) translateZ(45px); }
 .jk-cube i:nth-child(4) { background: var(--jk-peach); transform: rotateY(180deg) translateZ(45px); }
 .jk-cube i:nth-child(5) { background: var(--jk-sky); transform: rotateY(-90deg) translateZ(45px); }
 .jk-cube i:nth-child(6) { background: var(--jk-pink); transform: rotateX(-90deg) translateZ(45px); }
 @keyframes jk-cube { from { transform: rotateX(-24deg) rotateY(0); } to { transform: rotateX(-24deg) rotateY(360deg); } }

 /* the stripe band */
 .jk-band { position: absolute; left: -10%; right: -10%; height: 46px; display: flex; align-items: center; overflow: hidden; background: var(--jk-pink) repeating-linear-gradient(90deg, transparent 0 22px, rgba(51, 203, 189, 0.55) 22px 26px); color: var(--jk-ink); border-top: 3px solid var(--jk-ink); border-bottom: 3px solid var(--jk-ink); font: 400 20px/1 var(--jk-harsh); letter-spacing: 0.08em; white-space: nowrap; text-transform: uppercase; }
 .jk-band span { display: inline-flex; align-items: center; gap: 30px; padding-left: 30px; animation: jk-mq 22s linear infinite; }
 .jk-band b { display: inline-block; width: 18px; height: 18px; border-radius: 50%; background: var(--jk-yellow); border: 2px solid var(--jk-ink); }


 /* 01 · hello */
 .jk-hello { font-size: clamp(110px, 23vw, 360px); margin-top: 4vh; display: flex; }
 .jk-hello span { display: inline-block; animation: jk-drop 1.1s cubic-bezier(0.2, 1.6, 0.3, 1) both; animation-delay: calc(var(--i) * 0.08s); }
 .jk-hello span:last-child { color: var(--jk-pink); }
 @keyframes jk-drop { from { transform: translateY(-120%) rotate(-25deg); opacity: 0; } to { transform: none; opacity: 1; } }
 .jk-name { font-size: clamp(42px, 7.4vw, 118px); margin-top: 1.5vh; animation: jk-slam 0.7s 0.55s cubic-bezier(0.2, 1.8, 0.3, 1) both; }
 @keyframes jk-slam { from { transform: scaleX(1.6) translateX(-20%); opacity: 0; filter: blur(8px); } to { transform: none; opacity: 1; filter: none; } }
 .jk-lede { font-size: clamp(22px, 2.4vw, 34px); margin-top: 3vh; max-width: 620px; animation: jk-fade 1s 1s both; }
 @keyframes jk-fade { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
 .jk-slab-row { margin-top: 3vh; }
 .jk-slab { display: inline-block; background: var(--jk-ink); color: var(--jk-bone); padding: 10px 16px; font: 700 12px/1 var(--jk-mono); letter-spacing: 0.16em; text-transform: uppercase; }
 .jk-hint { position: absolute; right: 56px; bottom: 40px; }
 .jk--canvas .jk-hello span,
 .jk--canvas .jk-name,
 .jk--canvas .jk-lede { animation: none; }

 /* 02 · the blog */
 .jk-blog { background: var(--jk-slab); color: var(--jk-bone); }
 .jk-blog .jk-big { font-size: clamp(70px, 12vw, 200px); color: var(--jk-bone); position: relative; z-index: 2; margin-top: 4vh; }
 .jk-blog .jk-big em { font-style: normal; color: var(--jk-yellow); }
 .jk-copy { position: relative; z-index: 2; margin-top: 4vh; display: flex; gap: 56px; align-items: center; flex-wrap: wrap; }
 .jk-copy p { font-size: clamp(20px, 2vw, 28px); max-width: 460px; color: var(--jk-bone); }
 .jk-blog .jk-delicate { border-color: var(--jk-bone); outline-color: var(--jk-yellow); color: var(--jk-bone); }
 .jk-blog .jk-delicate::before,
 .jk-blog .jk-delicate::after { border-color: var(--jk-bone); background: var(--jk-slab); }

 /* 03 · work */
 .jk-work .jk-big { font-size: clamp(80px, 13vw, 220px); margin-top: 3vh; }
 .jk-projects { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3vw; margin-top: 5vh; max-width: 1180px; position: relative; z-index: 2; }
 .jk-proj { position: relative; display: block; background: var(--jk-bone); border: 4px solid var(--jk-ink); padding: 0 0 20px; text-decoration: none; color: var(--jk-ink); transition: transform 0.3s cubic-bezier(0.2, 2, 0.4, 1); }
 .jk-proj:nth-child(1) { transform: rotate(-2.5deg); }
 .jk-proj:nth-child(2) { transform: rotate(1.5deg) translateY(4vh); }
 .jk-proj:nth-child(3) { transform: rotate(-1deg) translateY(-1vh); }
 .jk-proj:hover { transform: rotate(0) scale(1.04); z-index: 3; }
 .jk-pat { height: clamp(80px, 13vh, 140px); border-bottom: 4px solid var(--jk-ink); }
 .jk-proj:nth-child(1) .jk-pat { background: var(--jk-teal) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Cg stroke='%230d0d0d' stroke-width='5' stroke-linecap='round'%3E%3Cpath d='M6 10 q6-6 12 0'/%3E%3Cpath d='M26 30 q6-6 12 0'/%3E%3C/g%3E%3Cg stroke='%23ffd60a' stroke-width='5' stroke-linecap='round'%3E%3Cpath d='M30 8 l4 8'/%3E%3Cpath d='M8 30 l8 4'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 44px 44px; }
 .jk-proj:nth-child(2) .jk-pat { background: var(--jk-yellow) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='20'%3E%3Cpath d='M0 15 L10 5 L20 15 L30 5 L40 15' fill='none' stroke='%237a3cff' stroke-width='4'/%3E%3C/svg%3E") 0 0 / 40px 20px; }
 .jk-proj:nth-child(3) .jk-pat { background-color: var(--jk-pink); background-image: radial-gradient(circle, var(--jk-ink) 3px, transparent 3.5px), radial-gradient(circle, var(--jk-bone) 3px, transparent 3.5px); background-size: 22px 22px; background-position: 0 0, 11px 11px; }
 .jk-marker { position: absolute; top: -20px; right: 16px; width: 46px; height: 46px; display: grid; place-items: center; font: 400 22px/1 var(--jk-harsh); border-radius: 50%; border: 3px solid var(--jk-ink); }
 .jk-proj:nth-child(1) .jk-marker { background: var(--jk-pink); }
 .jk-proj:nth-child(2) .jk-marker { background: var(--jk-teal); }
 .jk-proj:nth-child(3) .jk-marker { background: var(--jk-purple); color: var(--jk-bone); }
 .jk-tape-strip { position: absolute; top: -14px; left: 28px; width: 88px; height: 26px; background: rgba(255, 200, 154, 0.7); transform: rotate(-7deg); border-left: 1px dashed rgba(13, 13, 13, 0.3); border-right: 1px dashed rgba(13, 13, 13, 0.3); }
 .jk-proj-body { padding: 16px 18px 0; }
 .jk-kicker { color: rgba(13, 13, 13, 0.6); }
 .jk-proj h3 { font: 400 clamp(24px, 2.4vw, 36px)/0.95 var(--jk-harsh); text-transform: uppercase; margin-top: 8px; }
 .jk-proj .jk-soft { font-size: 19px; margin-top: 8px; }
 .jk-go { display: inline-block; margin-top: 14px; }

 /* 04 · bio */
 .jk-bio { background: var(--jk-concrete); }
 .jk-bio .jk-big { font-size: clamp(54px, 8.2vw, 136px); white-space: nowrap; margin-top: 3vh; }
 .jk-bio-grid { display: grid; grid-template-columns: minmax(180px, 240px) minmax(0, 640px); gap: 4vw; margin-top: 4vh; align-items: start; position: relative; z-index: 2; }
 .jk-portrait { position: relative; aspect-ratio: 3/4; border: 4px solid var(--jk-ink); overflow: hidden; background: var(--jk-teal) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Cg stroke='%230d0d0d' stroke-width='4' stroke-linecap='round' fill='none'%3E%3Cpath d='M6 10 q6-6 12 0'/%3E%3Cpath d='M26 30 q6-6 12 0'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 44px 44px; box-shadow: 10px 10px 0 var(--jk-pink), 10px 10px 0 2px var(--jk-ink); }
 .jk-portrait-sun { position: absolute; left: 12%; top: 9%; width: 46px; height: 46px; border-radius: 50%; background: var(--jk-yellow); border: 3px solid var(--jk-ink); }
 .jk-face { position: absolute; left: 50%; bottom: -10%; width: 72%; aspect-ratio: 1/1.25; transform: translateX(-50%); border: 3px solid var(--jk-ink); border-radius: 50% 50% 12% 12%; background: var(--jk-peach); }
 .jk-face::before { content: ''; position: absolute; left: -12%; right: -12%; top: -8%; height: 36%; background: var(--jk-ink); border-radius: 50% 50% 30% 30%; clip-path: polygon(0 100%, 8% 30%, 25% 60%, 40% 10%, 58% 50%, 75% 5%, 92% 45%, 100% 100%); }
 .jk-plate { position: absolute; left: 8%; right: 8%; bottom: 8%; background: var(--jk-ink); color: var(--jk-bone); padding: 8px; text-align: center; font: 700 10px/1.4 var(--jk-mono); letter-spacing: 0.12em; text-transform: uppercase; }
 .jk-bio-copy p { font-size: clamp(19px, 1.75vw, 26px); line-height: 1.3; }
 .jk-bio-copy p + p { margin-top: 2vh; }
 .jk-assoc { margin-top: 3vh; display: flex; flex-wrap: wrap; gap: 10px; }
 .jk-assoc span { font: 700 11px/1 var(--jk-mono); letter-spacing: 0.1em; text-transform: uppercase; padding: 7px 10px; border: 1px solid var(--jk-ink); border-radius: 99px; background: var(--jk-bone); }
 .jk-assoc span:nth-child(odd) { border-style: dashed; }
 .jk-bio-cta { margin-top: 4vh; display: flex; gap: 34px; align-items: center; flex-wrap: wrap; }
 .jk-foot { position: absolute; left: 56px; right: 56px; bottom: 28px; display: flex; justify-content: space-between; gap: 20px; }

 /* less motion, and the canvas: still */
 @media (prefers-reduced-motion: reduce) {
  .jk *,
  .jk *::before,
  .jk *::after { animation: none !important; transition: none !important; }
 }

 /* phones */
 @media (max-width: 760px) {
  .jk { --jk-frame: 12px; }
  .jk-panel,
  html.jk-hijack .jk-panel { padding: 30px 22px; }
  .jk-fr-b { padding: 0 18px; font-size: 7px; }
  .jk-progress { max-width: 120px; margin: 0 8px; }
  .jk-marquee { font-size: 7px; }
  .jk-hello { margin-top: 8vh; font-size: 19vw; }
  .jk-work .jk-big { font-size: 15vw; }
  .jk-blog .jk-big { font-size: 15vw; }
  .jk-hint { right: 22px; bottom: 22px; }
  .jk-projects { grid-template-columns: 1fr; gap: 16px; margin-top: 3vh; }
  .jk-proj { display: grid; grid-template-columns: 70px 1fr; padding: 0; }
  .jk-pat { height: auto; border-bottom: 0; border-right: 4px solid var(--jk-ink); }
  .jk-proj-body { padding: 10px 12px 12px; }
  .jk-proj .jk-soft,
  .jk-go { display: none; }
  .jk-proj:nth-child(2) { transform: rotate(1.5deg); }
  .jk-marker { width: 36px; height: 36px; font-size: 17px; top: -14px; }
  .jk-bio-grid { grid-template-columns: 1fr; gap: 18px; margin-top: 2vh; }
  .jk-bio .jk-big { white-space: normal; }
  .jk-portrait { display: none; }
  .jk-foot { left: 22px; right: 22px; bottom: 16px; flex-direction: column; gap: 6px; }
  .jk-tri-pills { width: 160px; height: 140px; }
  .jk-hide-s { display: none; }
 }
</style>
