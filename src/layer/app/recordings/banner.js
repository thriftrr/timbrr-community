// The recording banners (docs/recordings.md): a bar at the bottom of the
// page that tells a visitor their visit is recorded, or asks first. The
// recorder (app/recordings/record.js) loads this, a chunk of its own, only
// when the studio says to show one; it decides what each answer does.
//
// Plain DOM, styled with the site's brand variables (--site-*, see
// app/utils/brand.js) and plain fallbacks. It is a region, not a dialog: it
// never takes focus or blocks the page. It is never recorded itself (rr-block,
// data-tb-private), sits above the site chat's button (TbSiteChat.vue) when
// there is one, and never throws.

const STYLE_ID = 'tb-rec-banner-style';

export const BANNER_TEXT = {
 consent: {
  text: 'This site would like to record your visit, the pages, scrolling and clicks but never what you type, to see where people get stuck.',
  yes: 'Allow',
  no: 'No thanks',
 },
 notice: {
  text: 'This site records visits, the pages, scrolling and clicks but never what you type, to see where people get stuck.',
  yes: 'OK',
  no: "Don't record me",
 },
};

// The chat's button is fixed 16px from the bottom right and 44px or more
// tall, so with it on the page the bar sits 76px up, clear of it.
const CSS = `
.tb-rec-banner {
 position: fixed;
 left: 16px;
 right: 16px;
 bottom: calc(16px + env(safe-area-inset-bottom, 0px));
 z-index: 41;
 box-sizing: border-box;
 max-width: 560px;
 margin: 0 auto;
 padding: 16px;
 display: flex;
 flex-wrap: wrap;
 align-items: center;
 gap: 12px 16px;
 border: 1px solid var(--site-border, #e5e5e5);
 border-radius: var(--site-radius, 12px);
 background: var(--site-bg, #fff);
 color: var(--site-ink, #222);
 box-shadow: var(--site-shadow, 0 8px 24px rgba(0, 0, 0, 0.16));
 font: 16px/1.45 var(--site-font-body, system-ui, sans-serif);
 animation: tb-rec-banner-in 200ms ease-out;
}
html:has(.tb-chat__open) .tb-rec-banner {
 bottom: calc(76px + env(safe-area-inset-bottom, 0px));
}
.tb-rec-banner__text {
 flex: 1 1 260px;
 margin: 0;
}
.tb-rec-banner__actions {
 display: flex;
 flex-wrap: wrap;
 gap: 8px;
}
.tb-rec-banner__button {
 min-height: 44px;
 padding: 10px 18px;
 border: 1px solid var(--site-border, #ccc);
 border-radius: var(--site-control-radius, 9px);
 background: transparent;
 color: inherit;
 font: 600 16px/1.2 var(--site-font-body, system-ui, sans-serif);
 cursor: pointer;
}
.tb-rec-banner__button.is-primary {
 border-color: var(--site-accent, #2f6b4f);
 background: var(--site-accent, #2f6b4f);
 color: var(--site-accent-ink, #fff);
}
.tb-rec-banner__button:focus-visible {
 outline: 2px solid var(--site-accent, #2f6b4f);
 outline-offset: 2px;
}
@keyframes tb-rec-banner-in {
 from { opacity: 0; transform: translateY(8px); }
 to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
 .tb-rec-banner { animation: none; }
}
`;

function addStyle() {
 if (document.getElementById(STYLE_ID)) return;
 const style = document.createElement('style');
 style.id = STYLE_ID;
 style.textContent = CSS;
 document.head.appendChild(style);
}

// Shows one banner, `kind` 'consent' or 'notice'. `onYes` and `onNo` run
// once, after the banner is gone, for the primary and the other button.
// Returns { hide }, or null when it couldn't be shown. Only one banner shows
// at a time: a new one replaces the last.
export function showBanner({ kind, onYes, onNo }) {
 try {
  const words = BANNER_TEXT[kind];
  if (!words || !document.body) return null;
  addStyle();
  document.querySelector('.tb-rec-banner')?.remove();

  const bar = document.createElement('div');
  bar.className = 'tb-rec-banner rr-block';
  bar.setAttribute('data-tb-private', '');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Recording notice');

  const text = document.createElement('p');
  text.className = 'tb-rec-banner__text';
  text.textContent = words.text;

  const actions = document.createElement('div');
  actions.className = 'tb-rec-banner__actions';

  let done = false;
  const hide = () => {
   try {
    bar.remove();
   } catch {
    // Already gone.
   }
  };
  const button = (label, primary, then) => {
   const one = document.createElement('button');
   one.type = 'button';
   one.className = `tb-rec-banner__button${primary ? ' is-primary' : ''}`;
   one.textContent = label;
   one.addEventListener('click', () => {
    if (done) return;
    done = true;
    hide();
    try {
     then?.();
    } catch (error) {
     console.error('[recordings] a banner answer failed:', error);
    }
   });
   return one;
  };
  actions.append(button(words.yes, true, onYes), button(words.no, false, onNo));
  bar.append(text, actions);
  document.body.appendChild(bar);
  return { hide };
 } catch (error) {
  try {
   console.error("[recordings] the banner didn't show:", error);
  } catch {
   // Nothing left to tell.
  }
  return null;
 }
}
