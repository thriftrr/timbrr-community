<script setup>
 // Jon Knoll: the hyper page (blocks/jk_hyper.js). Stillness first: paper,
 // black, a strict grid and a lot of nothing; one Memphis accent per
 // section. One tesseract, drawn with three.js in heavy black lines (the
 // cube at w = +1 in ink, at w = −1 in pink, the edges through w in grey),
 // sits fixed beside the words. The page's own scroll is one clean
 // rotation through the fourth dimension, in the YW or ZW plane (the
 // block's choice): the inner cube swells and passes out through a face
 // while the outer one shrinks in, edges always straight. Over the page it
 // makes one full turn, and holds still when you stop.
 //
 // The scroll is the page's own; nothing is hijacked. On the studio's
 // canvas the frame is left out and the object sits in the block, so the
 // words can be typed into. With less motion asked for, nothing fades in
 // and there's no turn on load; the scroll still turns the object, since
 // the visitor is the one moving it. three.js is imported only in the
 // browser, only when this block is on a page. No WebGL: no object.
 const props = defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();

 useHead({
  link: [
   { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
   { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
   { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Instrument+Serif:ital@0;1&family=Space+Mono:wght@400;700&display=swap' },
  ],
 });

 const items = computed(() => (props.data.items ?? []).map((item, index) => ({ item, index })));
 const tags = computed(() => (props.data.bio_tags ?? []).filter((tag) => hasWords(tag)));
 const links = computed(() => (props.data.links ?? []).filter((link) => hasWords(link.label)));

 const root = ref(null);
 const hyper = ref(null);
 const sectionNo = ref('01 / 04');
 const plane = computed(() => (props.data.turn === 'zw' ? 'zw' : 'yw'));
 const readout = ref(`${plane.value} 0.00π`);
 const settled = ref(Boolean(canvas)); // the canvas shows everything at once

 let stop = () => {};

 onMounted(async () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;

  // arrive quietly
  const rises = [...root.value.querySelectorAll('.jk-rise')];
  let io = null;
  if (canvas || reduce) settled.value = true;
  else {
   io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
     if (e.isIntersecting) {
      e.target.classList.add('jk-in');
      io.unobserve(e.target);
     }
    }),
    { threshold: 0.2 },
   );
   rises.forEach((el) => io.observe(el));
  }

  const secs = [...root.value.querySelectorAll('.jk-sec')];
  let pTarget = 0;
  let p = 0;
  const readScroll = () => {
   const max = html.scrollHeight - innerHeight;
   pTarget = max > 0 ? scrollY / max : 0;
  };
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();

  // ── one tesseract ──
  let THREE = null;
  let renderer = null;
  let LineSegments2, LineSegmentsGeometry, LineMaterial;
  try {
   THREE = await import('three');
   ({ LineSegments2 } = await import('three/addons/lines/LineSegments2.js'));
   ({ LineSegmentsGeometry } = await import('three/addons/lines/LineSegmentsGeometry.js'));
   ({ LineMaterial } = await import('three/addons/lines/LineMaterial.js'));
   renderer = new THREE.WebGLRenderer({ canvas: hyper.value, antialias: true, alpha: true });
  } catch {
   renderer = null;
  }

  const narrow = innerWidth < 760;
  const V = []; // the 16 corners of {−1, 1}⁴
  for (let i = 0; i < 16; i++) V.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const E = []; // the 32 edges: corners one coordinate apart
  for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (j > i) E.push([i, j, b]); }
  const S = 1; // one rotation and a perspective keep every edge straight
  const SEG = E.length * S;
  const positions = new Float32Array(SEG * 6);

  let scene, camera, geo, mat, mesh;
  const disposables = [];
  if (renderer) {
   renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
   scene = new THREE.Scene();
   camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
   camera.position.set(0, 0, 10);
   geo = new LineSegmentsGeometry();
   geo.setPositions(positions);
   // Full colour everywhere: how much it shows is the canvas's opacity.
   const ink = new THREE.Color('#0d0d0d');
   const pink = new THREE.Color('#ff4f8b');
   const grey = new THREE.Color('#a39e95');
   const colors = new Float32Array(SEG * 6);
   E.forEach(([a, , b], e) => {
    const c = b === 3 ? grey : V[a][3] > 0 ? ink : pink;
    for (let s = 0; s < S; s++) colors.set([c.r, c.g, c.b, c.r, c.g, c.b], (e * S + s) * 6);
   });
   geo.setColors(colors);
   mat = new LineMaterial({ linewidth: narrow ? 2.4 : 3.2, vertexColors: true, worldUnits: false });
   mesh = new LineSegments2(geo, mat);
   mesh.frustumCulled = false;
   mesh.scale.setScalar(narrow ? 0.72 : 0.74);
   scene.add(mesh);
   disposables.push(geo, mat);
  }

  let dirty = true;
  const resize = () => {
   if (!renderer) return;
   const w = hyper.value.clientWidth, h = hyper.value.clientHeight;
   if (!w || !h) return;
   renderer.setSize(w, h, false);
   camera.aspect = w / h;
   // fit the whole turn in the narrower side: tall phones step back
   camera.position.z = 10 / Math.min(1, camera.aspect);
   camera.updateProjectionMatrix();
   mat.resolution.set(w, h);
   dirty = true;
  };
  addEventListener('resize', resize);
  resize();

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const place = (t) => {
   const intro = canvas || reduce ? 1 : easeOut(Math.min(1, t / 1.8)); // on load it turns once into place, then waits
   const ang = p * Math.PI * 2 + (1 - intro) * Math.PI * 0.9; // one full turn over the page
   const ca = Math.cos(ang), sa = Math.sin(ang);
   const zw = plane.value === 'zw';
   const ax = 0.42, ay = 0.62; // a fixed, slightly isometric view; only w moves
   const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
   const D = 3.1; // the corners reach |w| = √2 at most, so this never divides by nothing
   const pt = (x, y, z, w) => {
    let tx;
    if (zw) { tx = z * ca - w * sa; w = z * sa + w * ca; z = tx; }
    else { tx = y * ca - w * sa; w = y * sa + w * ca; y = tx; }
    const f = D / (D - w); // perspective from the fourth dimension
    x *= f; y *= f; z *= f;
    tx = x * cy + z * sy; z = -x * sy + z * cy; x = tx;
    tx = y * cx - z * sx; z = y * sx + z * cx; y = tx;
    return [x, y, z];
   };
   E.forEach(([a, b], e) => {
    const A = V[a], B = V[b];
    let prev = pt(A[0], A[1], A[2], A[3]);
    for (let s = 1; s <= S; s++) {
     const u = s / S;
     const cur = pt(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, A[3] + (B[3] - A[3]) * u);
     const o = (e * S + s - 1) * 6;
     positions[o] = prev[0]; positions[o + 1] = prev[1]; positions[o + 2] = prev[2];
     positions[o + 3] = cur[0]; positions[o + 4] = cur[1]; positions[o + 5] = cur[2];
     prev = cur;
    }
   });
   const buf = geo.attributes.instanceStart.data;
   buf.array.set(positions);
   buf.needsUpdate = true;
   readout.value = `${plane.value} ${((ang / Math.PI) % 2).toFixed(2)}π`;
  };

  // Where it rests: top right in the first section, then left, right,
  // left. It slides across as each boundary passes the middle of the
  // window, and is only fully there while it slides; inside a section it
  // stays faint behind the words.
  const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const frameSize = parseFloat(getComputedStyle(root.value).getPropertyValue('--jk-frame')) || 24;
  const REST = 0.2;
  let lastStyle = '';
  let cur = null; // where it is drawn: eased toward where the scroll says, so it glides, never jitters
  let lastT = 0;
  const travel = (rects, t) => {
   const el = hyper.value;
   if (!el) return;
   // the steady window height: innerHeight jumps as phone toolbars come and go
   const vh = document.documentElement.clientHeight || innerHeight, vw = innerWidth;
   let s = 0, near = 0;
   for (let k = 1; k < rects.length; k++) {
    const u = (rects[k].top - vh / 2) / vh; // where this boundary is, in windows from the middle
    s += smooth((0.3 - u) / 0.6);
    near = Math.max(near, 1 - Math.abs(u) / 0.4);
   }
   const w = el.clientWidth, h = el.clientHeight;
   const hang = narrow ? w * 0.12 : 0; // on phones it may hang past the frame a little
   const spot = (k) => ({
    x: k % 2 ? frameSize - hang : vw - frameSize - w + hang,
    y: k === 0 ? frameSize + vh * (narrow ? 0.05 : 0.06) : (vh - h) / 2,
   });
   const k = Math.floor(s), f = s - k, A = spot(k), B = spot(k + 1);
   const x = A.x + (B.x - A.x) * f, y = A.y + (B.y - A.y) * f;
   const intro = canvas || reduce ? 0 : 1 - smooth(t / 2.6); // fully there for the first turn on load
   const o = REST + (1 - REST) * Math.max(smooth(near), intro);
   const dt = Math.min(0.1, Math.max(0, t - lastT));
   lastT = t;
   const ease = reduce || !cur ? 1 : 1 - Math.pow(1 - 0.1, dt * 60); // the same easing at any frame rate
   if (!cur) cur = { x, y, o };
   cur.x += (x - cur.x) * ease;
   cur.y += (y - cur.y) * ease;
   cur.o += (o - cur.o) * ease;
   const style = `${cur.x.toFixed(1)},${cur.y.toFixed(1)},${cur.o.toFixed(3)}`;
   if (style === lastStyle) return;
   lastStyle = style;
   el.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0)`;
   el.style.opacity = cur.o.toFixed(3);
  };

  let raf = 0;
  const t0 = performance.now();
  const frame = (now) => {
   const t = (now - t0) / 1000;
   const moving = Math.abs(pTarget - p) > 1e-5;
   p += (pTarget - p) * (reduce ? 1 : 0.12); // follows the scroll closely, stops when you stop
   if (renderer && (moving || dirty || t < 2)) {
    place(t);
    renderer.render(scene, camera);
    dirty = false;
   }
   const mid = innerHeight / 2;
   const rects = secs.map((s) => s.getBoundingClientRect());
   const i = rects.findIndex((r) => r.top <= mid && r.bottom > mid);
   if (i >= 0) sectionNo.value = `0${i + 1} / 0${secs.length}`;
   if (!canvas) travel(rects, t);
   raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  stop = () => {
   cancelAnimationFrame(raf);
   removeEventListener('scroll', readScroll);
   removeEventListener('resize', resize);
   io?.disconnect();
   for (const d of disposables) d.dispose?.();
   renderer?.dispose();
  };
 });

 onBeforeUnmount(() => stop());
</script>

<template>
 <div ref="root" class="jk" :class="{ 'jk--canvas': canvas, 'jk--settled': settled }">
  <!-- the frame: still, hairline, quiet labels -->
  <template v-if="!canvas">
   <div class="jk-fr jk-fr-t" aria-hidden="true"><span>{{ data.frame_left }}</span><span>{{ data.frame_right }}</span></div>
   <div class="jk-fr jk-fr-l" aria-hidden="true"></div>
   <div class="jk-fr jk-fr-r" aria-hidden="true"></div>
   <div class="jk-fr jk-fr-b" aria-hidden="true"><span>{{ sectionNo }}</span><span class="jk-readout">{{ readout }}</span></div>
   <div class="jk-corner jk-c1" aria-hidden="true"><i></i></div>
   <div class="jk-corner jk-c2" aria-hidden="true"><i></i></div>
   <div class="jk-corner jk-c3" aria-hidden="true"><i></i></div>
   <div class="jk-corner jk-c4" aria-hidden="true"><i></i></div>
  </template>

  <canvas ref="hyper" class="jk-hyper" aria-hidden="true"></canvas>

  <div class="jk-main">
   <!-- 01 · hello -->
   <section class="jk-sec" aria-label="Hello">
    <TbText :data="data" field="hero_label" tag="p" class="jk-mono jk-label jk-rise" />
    <h1 class="jk-harsh jk-hello jk-rise" :aria-label="data.hero_hello">{{ data.hero_hello }}<span class="jk-dot" aria-hidden="true"></span></h1>
    <div class="jk-col">
     <TbText :data="data" field="hero_name" tag="p" class="jk-harsh jk-name jk-rise" />
     <TbText :data="data" field="hero_lede" tag="p" class="jk-soft jk-lede jk-rise" />
     <TbText :data="data" field="hero_hint" tag="p" class="jk-mono jk-quiet jk-hint jk-rise" />
    </div>
   </section>

   <!-- 02 · the blog -->
   <section class="jk-sec" aria-label="The blog">
    <div class="jk-col">
     <TbText :data="data" field="blog_label" tag="p" class="jk-mono jk-label jk-rise" />
     <h2 class="jk-harsh jk-big jk-rise"><TbText :data="data" field="blog_line1" /><br /><TbText :data="data" field="blog_line2" class="jk-mark" /><br /><TbText :data="data" field="blog_line3" /></h2>
     <TbText :data="data" field="blog_note" tag="p" class="jk-soft jk-blog-note jk-rise" multiline />
     <p class="jk-blog-cta jk-rise"><a class="jk-btn" :href="data.blog_to || undefined"><TbText :data="data" field="blog_button" /></a></p>
    </div>
   </section>

   <!-- 03 · work: a brutal list, one coloured square per row -->
   <section class="jk-sec" aria-label="Selected work">
    <div class="jk-col">
     <TbText :data="data" field="work_label" tag="p" class="jk-mono jk-label jk-rise" />
     <TbText :data="data" field="work_title" tag="h2" class="jk-harsh jk-big jk-rise" />
     <div class="jk-rows jk-rise">
      <a v-for="{ item, index } in items" :key="index" class="jk-row" :href="item.to || undefined">
       <span class="jk-n jk-mono"><i aria-hidden="true"></i>0{{ index + 1 }}</span>
       <span class="jk-row-body">
        <TbText :data="data" :field="`items.${index}.kicker`" tag="span" class="jk-mono jk-quiet jk-kicker" />
        <TbText :data="data" :field="`items.${index}.title`" tag="h3" />
        <TbText :data="data" :field="`items.${index}.line`" tag="span" class="jk-soft jk-line" />
       </span>
       <span v-if="hasWords(data.work_link)" class="jk-mono jk-go">{{ data.work_link }}</span>
      </a>
     </div>
    </div>
   </section>

   <!-- 04 · about -->
   <section class="jk-sec" aria-label="About">
    <div class="jk-col">
     <TbText :data="data" field="bio_label" tag="p" class="jk-mono jk-label jk-rise" />
     <TbText :data="data" field="bio_title" tag="h2" class="jk-harsh jk-big jk-rise" />
     <div class="jk-about jk-rise">
      <div class="jk-portrait" aria-hidden="true"><i></i><span class="jk-mono jk-quiet">{{ data.portrait_label }}</span></div>
      <div>
       <TbText :data="data" field="bio_p1" tag="p" multiline />
       <TbText :data="data" field="bio_p2" tag="p" class="jk-soft" />
       <p v-if="tags.length" class="jk-mono jk-quiet jk-tools"><span v-for="tag in tags" :key="tag">{{ tag }}</span></p>
       <div class="jk-about-cta">
        <a class="jk-btn" :href="data.bio_to || undefined"><TbText :data="data" field="bio_button" /></a>
        <span v-if="links.length" class="jk-mono">
         <template v-for="(link, i) in links" :key="i"><span v-if="i"> &nbsp;·&nbsp; </span><a :href="link.to || undefined">{{ link.label }}</a></template>
        </span>
       </div>
      </div>
     </div>
     <p class="jk-mono jk-quiet jk-foot"><span>{{ data.foot_left }}</span><span>{{ data.foot_right }}</span></p>
    </div>
   </section>
  </div>
 </div>
</template>

<style>
 /* Stillness first. Brutalist paper, black, a strict grid and a lot of
    nothing; Memphis down to one small accent per section. */
 .jk {
  --jk-frame: 24px;
  --jk-gutter: clamp(28px, 5vw, 80px);
  --jk-ink: #0d0d0d;
  --jk-bone: #f1eee8;
  --jk-hair: rgba(13, 13, 13, 0.18);
  --jk-quiet: rgba(13, 13, 13, 0.55);
  --jk-pink: #ff4f8b;
  --jk-yellow: #ffd60a;
  --jk-teal: #33cbbd;
  --jk-purple: #7a3cff;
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
 .jk :where(p, h1, h2, h3) { margin: 0; padding: 0; }
 :where(.jk) a { color: inherit; }

 /* the frame */
 .jk-fr { position: fixed; z-index: 60; pointer-events: none; background: var(--jk-bone); font: 700 9px/1 var(--jk-mono); letter-spacing: 0.16em; text-transform: uppercase; }
 .jk-fr-t,
 .jk-fr-b { left: 0; right: 0; height: var(--jk-frame); display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--jk-frame) + 12px); }
 .jk-fr-t { top: 0; border-bottom: 1px solid var(--jk-ink); }
 .jk-fr-b { bottom: 0; border-top: 1px solid var(--jk-ink); }
 .jk-fr-l,
 .jk-fr-r { top: 0; bottom: 0; width: var(--jk-frame); }
 .jk-fr-l { left: 0; border-right: 1px solid var(--jk-ink); }
 .jk-fr-r { right: 0; border-left: 1px solid var(--jk-ink); }
 .jk-corner { position: fixed; z-index: 61; width: var(--jk-frame); height: var(--jk-frame); display: grid; place-items: center; background: var(--jk-bone); pointer-events: none; }
 .jk-corner i { display: block; width: 7px; height: 7px; }
 .jk-c1 { top: 0; left: 0; }
 .jk-c1 i { background: var(--jk-pink); border-radius: 50%; }
 .jk-c2 { top: 0; right: 0; }
 .jk-c2 i { background: var(--jk-ink); }
 .jk-c3 { bottom: 0; left: 0; }
 .jk-c3 i { background: var(--jk-ink); }
 .jk-c4 { bottom: 0; right: 0; }
 .jk-c4 i { border: 1.5px solid var(--jk-ink); border-radius: 50%; }
 .jk-readout { font-variant-numeric: tabular-nums; }

 /* the object */
 /* placed by script: it travels from side to side between sections */
 .jk-hyper { position: fixed; top: 0; left: 0; width: 44vw; height: min(72vh, 48vw); height: min(72svh, 48vw); z-index: 1; pointer-events: none; opacity: 0.2; transform: translate3d(calc(100vw - var(--jk-frame) - 100%), calc(var(--jk-frame) + 6vh), 0); will-change: transform, opacity; }
 .jk--canvas .jk-hyper { position: absolute; top: 24vh; left: auto; right: 0; height: 60vh; transform: none; opacity: 0.2; }

 /* content */
 .jk-main { position: relative; z-index: 2; padding: var(--jk-frame); }
 .jk--canvas .jk-main { padding: 0; }
 .jk-sec { min-height: calc(100vh - var(--jk-frame) * 2); padding: clamp(64px, 12vh, 140px) var(--jk-gutter); display: flex; flex-direction: column; justify-content: center; border-bottom: 1px solid var(--jk-ink); }
 .jk-sec:last-child { border-bottom: 0; }
 .jk-col { max-width: min(620px, 44vw); }
 .jk-harsh { font-family: var(--jk-harsh); font-weight: 400; text-transform: uppercase; line-height: 0.86; letter-spacing: -0.005em; }
 .jk-mono { font: 700 11px/1.5 var(--jk-mono); letter-spacing: 0.14em; text-transform: uppercase; }
 .jk-soft { font-family: var(--jk-soft); font-style: italic; }
 .jk-quiet { color: var(--jk-quiet); }

 /* delicate trim, used sparingly */
 .jk-label { display: inline-block; align-self: flex-start; padding: 7px 12px; border: 3px double var(--jk-ink); outline: 1px dashed var(--jk-pink); outline-offset: 5px; margin-bottom: clamp(36px, 6vh, 64px); }
 .jk-btn { display: inline-flex; align-items: center; gap: 14px; font: 400 clamp(18px, 1.6vw, 24px)/1 var(--jk-harsh); text-transform: uppercase; text-decoration: none; color: var(--jk-bone); background: var(--jk-ink); padding: 18px 26px; outline: 1px dashed var(--jk-ink); outline-offset: 6px; transition: outline-offset 0.3s ease; }
 :where(.jk) .jk-btn { color: var(--jk-bone); }
 .jk-btn:hover { outline-offset: 10px; }
 .jk-btn:focus-visible { outline: 2px solid var(--jk-pink); }

 /* 01 · hello */
 .jk-hello { font-size: clamp(88px, 15vw, 250px); white-space: nowrap; }
 .jk-dot { display: inline-block; width: 0.16em; height: 0.16em; background: var(--jk-pink); margin-left: 0.04em; vertical-align: baseline; }
 .jk-name { font-size: clamp(30px, 3.6vw, 58px); margin-top: clamp(28px, 5vh, 56px); }
 .jk-lede { font-size: clamp(22px, 2vw, 30px); line-height: 1.35; margin-top: 22px; max-width: 520px; }
 .jk-hint { margin-top: clamp(48px, 10vh, 110px); }

 /* 02 · the blog */
 .jk-big { font-size: clamp(64px, 8.6vw, 150px); }
 .jk-mark { position: relative; display: inline-block; z-index: 0; }
 .jk-mark::after { content: ''; position: absolute; left: -0.04em; right: -0.04em; bottom: 0.08em; height: 0.22em; background: var(--jk-yellow); z-index: -1; }
 .jk-blog-note { font-size: clamp(20px, 1.7vw, 26px); line-height: 1.4; margin-top: 34px; max-width: 500px; }
 .jk-blog-cta { margin-top: 44px; }

 /* 03 · work */
 .jk-rows { margin-top: clamp(40px, 7vh, 72px); border-top: 1px solid var(--jk-ink); }
 .jk-row { display: grid; grid-template-columns: 56px 1fr auto; gap: 20px; align-items: baseline; padding: 26px 0; border-bottom: 1px solid var(--jk-hair); text-decoration: none; }
 .jk-n { display: flex; align-items: center; gap: 10px; }
 .jk-n i { display: block; width: 9px; height: 9px; }
 .jk-row:nth-child(1) .jk-n i { background: var(--jk-pink); }
 .jk-row:nth-child(2) .jk-n i { background: var(--jk-teal); }
 .jk-row:nth-child(3) .jk-n i { background: var(--jk-purple); }
 .jk-row-body { display: flex; flex-direction: column; gap: 8px; }
 .jk-row h3 { font: 400 clamp(24px, 2.4vw, 38px)/1 var(--jk-harsh); text-transform: uppercase; }
 .jk-line { font-size: 19px; }
 .jk-go { white-space: nowrap; }
 .jk-row:hover h3 { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }

 /* 04 · about */
 .jk-about { display: grid; grid-template-columns: 150px 1fr; gap: 40px; margin-top: clamp(40px, 7vh, 72px); align-items: start; }
 .jk-portrait { aspect-ratio: 3/4; border: 1px solid var(--jk-ink); position: relative; display: flex; align-items: flex-end; padding: 10px; }
 .jk-portrait i { position: absolute; top: 14px; right: 14px; width: 22px; height: 22px; border-radius: 50%; background: var(--jk-yellow); }
 .jk-about p { font-size: clamp(20px, 1.7vw, 26px); line-height: 1.4; }
 .jk-about p + p { margin-top: 16px; }
 .jk-about p.jk-tools { margin-top: 28px; display: flex; flex-wrap: wrap; gap: 6px 22px; font: 700 11px/1.5 var(--jk-mono); }
 .jk-about-cta { margin-top: 40px; display: flex; gap: 30px; align-items: center; flex-wrap: wrap; }
 .jk-foot { display: flex; justify-content: space-between; gap: 20px; margin-top: clamp(64px, 12vh, 120px); padding-top: 18px; border-top: 1px solid var(--jk-hair); }

 /* arrive quietly */
 .jk-rise { opacity: 0; transform: translateY(14px); transition: opacity 0.9s ease, transform 0.9s ease; }
 .jk-rise.jk-in,
 .jk--settled .jk-rise { opacity: 1; transform: none; }
 .jk--settled .jk-rise { transition: none; }

 @media (prefers-reduced-motion: reduce) {
  .jk-rise { opacity: 1; transform: none; transition: none; }
  .jk-btn { transition: none; }
 }

 /* phones: the object goes behind the words, pale */
 @media (max-width: 760px) {
  .jk { --jk-frame: 12px; --jk-gutter: 22px; }
  .jk-fr { font-size: 7px; }
  .jk-fr-t,
  .jk-fr-b { padding: 0 18px; }
  .jk-hyper { width: 82vw; height: 82vw; } /* a canvas won't stretch between left and right: always a set size */
  .jk-col { max-width: none; }
  .jk-hello { font-size: 21vw; }
  .jk-sec { padding: 72px var(--jk-gutter); }
  .jk-row { grid-template-columns: 40px 1fr; gap: 12px; }
  .jk-go { display: none; }
  .jk-about { grid-template-columns: 1fr; }
  .jk-portrait { display: none; }
  .jk-foot { flex-direction: column; gap: 6px; }
 }
</style>
