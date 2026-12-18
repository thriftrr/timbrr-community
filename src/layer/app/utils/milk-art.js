// MILK's stand-in drawings (LUCI): what an Art slot shows while it has no
// photo, ported from the design's "Art slot" component (Doop canvas
// SzuXghtFMk). Each is a hand-drawn scribble in a 200×250 box, stroked in the
// slot's ink; parts with class "hot" are filled red. `fit` is how it sits in
// a box of another shape ('slice' fills and crops, 'meet' shows it whole) and
// `garment` drawings sit inset, like a shirt on a hanger. waves, record, bars
// and jacket are ours: the design draws those with painting, cover, studio
// and hoodie.
//
// Only fixed markup lives here (no data from a page), so <MilkKitArt> can
// draw it with v-html.

export const MILK_ART = {
 painting: {
  fit: 'slice',
  body: '<path d="M-10 60 C40 20 90 110 150 50 S230 70 210 30" stroke-width="26"/><path d="M-20 150 C30 120 70 190 120 140 S190 120 230 170" stroke-width="14"/><circle cx="132" cy="118" r="34" class="hot"/><path d="M20 230 L70 180 L95 205 L140 160 L210 225" stroke-width="6"/><path d="M30 95 l40 18 M110 200 l30 -30 M150 85 l22 34" stroke-width="3"/>',
 },
 tee: {
  fit: 'meet',
  garment: true,
  body: '<path d="M62 52 L88 40 Q100 54 112 40 L138 52 L166 86 L146 100 L138 90 L138 214 L62 214 L62 90 L54 100 L34 86 Z" stroke-width="3"/>',
 },
 hoodie: {
  fit: 'meet',
  garment: true,
  body: '<path d="M70 58 Q100 18 130 58 L160 70 L176 160 L156 164 L146 110 L146 222 L54 222 L54 110 L44 164 L24 160 L40 70 Z" stroke-width="3"/><path d="M78 60 Q100 86 122 60 M92 76 L90 112 M108 76 L110 112 M70 176 L130 176" stroke-width="2.5"/>',
 },
 face: {
  fit: 'meet',
  body: '<path d="M100 40 C150 40 162 90 158 130 C154 180 128 214 100 214 C70 214 44 180 42 130 C40 86 54 40 100 40 Z" stroke-width="4"/><path d="M68 110 l22 22 M90 110 l-22 22 M112 110 l22 22 M134 110 l-22 22" stroke-width="5"/><path d="M74 172 q26 -16 52 0" stroke-width="4"/><path d="M100 140 l-6 18 h10" stroke-width="3"/>',
 },
 studio: {
  fit: 'slice',
  body: '<path d="M10 125 h14 M30 105 v40 M40 85 v80 M50 110 v30 M60 70 v110 M70 95 v60 M80 60 v130 M90 100 v50 M100 80 v90 M110 115 v20 M120 66 v118 M130 92 v66 M140 104 v42 M150 74 v102 M160 112 v26 M170 96 v58 M180 118 v14 M190 125 h10" stroke-width="5"/>',
 },
 cover: {
  fit: 'slice',
  body: '<circle cx="100" cy="125" r="86" stroke-width="3"/><circle cx="100" cy="125" r="62" stroke-width="1.5"/><circle cx="100" cy="125" r="40" stroke-width="1.5"/><circle cx="100" cy="125" r="14" class="hot"/>',
 },
 portrait: {
  fit: 'slice',
  body: '<circle cx="100" cy="92" r="40" stroke-width="4"/><path d="M24 250 C30 170 70 150 100 150 C130 150 170 170 176 250" stroke-width="4"/><path d="M70 60 C80 40 130 36 138 70" stroke-width="8"/>',
 },
 // A wavy painting: thick bands of paint, one red sun.
 waves: {
  fit: 'slice',
  body: '<path d="M-20 40 C30 10 70 70 120 40 S200 20 230 50" stroke-width="18"/><path d="M-20 100 C40 70 80 130 130 100 S200 80 230 110" stroke-width="30"/><path d="M-20 170 C30 140 80 200 130 165 S200 150 230 180" stroke-width="12"/><path d="M-20 225 C40 205 90 245 140 220 S200 210 230 230" stroke-width="22"/><circle cx="150" cy="70" r="26" class="hot"/>',
 },
 // A record: grooves, a red label, the hole.
 record: {
  fit: 'meet',
  body: '<circle cx="100" cy="125" r="88" stroke-width="4"/><circle cx="100" cy="125" r="76" stroke-width="1.2"/><circle cx="100" cy="125" r="66" stroke-width="1.2"/><circle cx="100" cy="125" r="56" stroke-width="1.2"/><circle cx="100" cy="125" r="46" stroke-width="1.2"/><circle cx="100" cy="125" r="28" class="hot"/><circle cx="100" cy="125" r="4" stroke-width="3"/><path d="M150 60 q16 14 22 34" stroke-width="3"/>',
 },
 // A waveform: heavy bars around a centre line.
 bars: {
  fit: 'slice',
  body: '<path d="M8 125 h184" stroke-width="1.5"/><path d="M16 112 v26 M28 96 v58 M40 80 v90 M52 104 v42 M64 64 v122 M76 88 v74 M88 52 v146 M100 76 v98 M112 100 v50 M124 60 v130 M136 86 v78 M148 70 v110 M160 98 v54 M172 84 v82 M184 110 v30" stroke-width="8"/>',
 },
 // A work jacket: collar, open front, two chest pockets, cuffs.
 jacket: {
  fit: 'meet',
  garment: true,
  body: '<path d="M72 46 L100 60 L128 46 L160 62 L178 168 L156 172 L146 112 L146 222 L54 222 L54 112 L44 172 L22 168 L40 62 Z" stroke-width="3"/><path d="M72 46 L88 78 L100 60 L112 78 L128 46 M100 60 V222 M64 100 h22 v22 h-22 Z M114 100 h22 v22 h-22 Z M24 158 L46 162 M176 158 L154 162" stroke-width="2.5"/><circle cx="104" cy="96" r="2.5" class="hot"/><circle cx="104" cy="136" r="2.5" class="hot"/><circle cx="104" cy="176" r="2.5" class="hot"/>',
 },
};

export const MILK_ART_KINDS = Object.keys(MILK_ART);
export const MILK_ART_TONES = ['wall', 'paper', 'red'];
export const MILK_ART_RATIOS = ['4x5', '1x1', '3x2', '16x9', 'fill'];

export const milkArt = (kind) => MILK_ART[kind] ?? MILK_ART.painting;

// The gutter wall's own art (Home SJyv3W5xBu, Art sb0ge86GeP): a thick line
// in the brand color and a thin one in the text color, wandering down each
// side strip. CSS variables can't reach into a background image, so each line
// is a mask (black where the line is) that KitBlock fills with its color:
// the lines follow the brand when it changes.
const WALL = {
 left: {
  accent: '<path d="M-10 80 C40 200 10 320 70 460 S0 700 50 880 S-10 1160 60 1300 S10 1600 40 1760 S0 1900 30 2000" fill="none" stroke="#000" stroke-width="18"/>',
  ink: '<path d="M60 0 C20 160 50 300 0 520 S60 860 10 1080 S50 1400 0 1620 S40 1880 20 2000" fill="none" stroke="#000" stroke-width="6"/>',
 },
 right: {
  accent: '<path d="M70 40 C10 220 60 380 0 560 S64 820 10 1000 S70 1300 0 1480 S50 1800 20 2000" fill="none" stroke="#000" stroke-width="18"/>',
  ink: '<path d="M0 120 C50 300 10 480 60 700 S0 1000 50 1240 S10 1560 60 1780" fill="none" stroke="#000" stroke-width="6"/>',
 },
};

// url("data:image/svg+xml,…") for one line (accent | ink) of one side's strip, ready for a CSS mask.
export function milkWallArt(side = 'left', line = 'accent') {
 const art = WALL[side] ?? WALL.left;
 const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 2000" preserveAspectRatio="none">${art[line] ?? art.accent}</svg>`;
 return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
