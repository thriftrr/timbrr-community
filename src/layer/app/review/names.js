import { reactive } from 'vue';
import { WORDS } from './words.js';

// What each address is called on the bar. The studio says, in its gate
// (`names: { dev, staging, production }`, TIM-85), so the bar uses the same
// words as the studio's own screens; the overlay names no product itself.
// Until the gate answers, or from a studio too old to send them, the bar uses
// the plain fallbacks in words.js.
export const envNames = reactive({ dev: WORDS.dev, staging: WORDS.staging, production: WORDS.live });

const KEYS = ['dev', 'staging', 'production'];

// Takes the gate's names. Each is used only when it's a short plain string;
// anything else keeps what's there. Vue draws them as text, never as HTML.
export function setEnvNames(names) {
 if (!names || typeof names !== 'object') return;
 for (const key of KEYS) {
  const value = typeof names[key] === 'string' ? names[key].replace(/\s+/g, ' ').trim() : '';
  if (value && value.length <= 40) envNames[key] = value;
 }
}

// The name of the address of this kind ('dev' or 'staging').
export const envName = (kind) => (kind === 'staging' ? envNames.staging : envNames.dev);
